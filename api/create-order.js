// Creates an order. Prices, stock and totals are always read from the database here, never trusted from the browser.
// method "whatsapp": saves the order (guest or signed in) so it shows in the admin dashboard; the customer then continues on WhatsApp.
// method "online":   requires sign-in, creates a Razorpay order and returns what the checkout popup needs.
const crypto = require("crypto");
const { db, send, body, userFrom, payConfig } = require("./_lib");

const MAX_QTY = 9;
const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const digits = v => String(v == null ? "" : v).replace(/\D/g, "").slice(0, 15);
const p2 = n => String(n).padStart(2, "0");
function newOrderNo() {
  const d = new Date();
  return "ZIS-" + String(d.getFullYear()).slice(2) + p2(d.getMonth() + 1) + p2(d.getDate()) + "-" + crypto.randomBytes(2).toString("hex").toUpperCase();
}

module.exports = async function (req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const b = await body(req);
    const method = b.method === "online" ? "online" : "whatsapp";
    const rawItems = Array.isArray(b.items) ? b.items.slice(0, 40) : [];
    if (!rawItems.length) return send(res, 400, { error: "Your cart is empty." });

    const c = b.customer || {};
    const customer = { name: str(c.name, 80), phone: digits(c.phone), address: str(c.address, 400), email: str(c.email, 120) };
    const user = await userFrom(req);
    const pay = payConfig();

    if (method === "online") {
      if (!pay.enabled) return send(res, 400, { error: "Online payment is not available right now. Please order on WhatsApp." });
      if (!user) return send(res, 401, { error: "Please sign in to pay online." });
      if (customer.name.length < 2) return send(res, 400, { error: "Please add your name in Profile." });
      if (customer.phone.length < 10 || customer.phone.length > 13) return send(res, 400, { error: "Please add a valid phone number in Profile." });
      if (customer.address.length < 10 || !/\b\d{6}\b/.test(customer.address)) return send(res, 400, { error: "Please add your full delivery address with a 6-digit pincode in Profile." });
      customer.email = user.email || customer.email;
    }

    // merge duplicate id+size lines and validate quantities
    const merged = new Map();
    for (const i of rawItems) {
      const qty = Math.floor(Number(i.qty));
      if (!i || !i.id || !i.size || !(qty >= 1)) return send(res, 400, { error: "Some cart items are invalid." });
      const k = i.id + "|" + i.size;
      merged.set(k, { id: String(i.id), size: String(i.size), qty: Math.min(MAX_QTY, (merged.get(k) ? merged.get(k).qty : 0) + qty) });
    }

    const ids = [...new Set([...merged.values()].map(i => i.id))];
    const { data: prods, error: pe } = await db().from("products").select("*").in("id", ids).eq("active", true);
    if (pe) throw pe;
    const byId = Object.fromEntries((prods || []).map(p => [p.id, p]));

    const lines = []; let subtotal = 0, unpriced = false;
    for (const i of merged.values()) {
      const p = byId[i.id];
      if (!p) return send(res, 400, { error: "One of the items in your cart is no longer available." });
      if (!(p.sizes || []).includes(i.size)) return send(res, 400, { error: `${p.name}: size ${i.size} is not available.` });
      const left = p.stock && typeof p.stock[i.size] === "number" ? p.stock[i.size] : Infinity;
      if (left <= 0) return send(res, 400, { error: `${p.name} (${i.size}) is sold out.` });
      if (i.qty > left) return send(res, 400, { error: `Only ${left} left of ${p.name} (${i.size}).` });
      if (p.price == null) unpriced = true; else subtotal += p.price * i.qty;
      lines.push({ id: p.id, name: p.name, code: p.code || "", size: i.size, qty: i.qty, price: p.price });
    }
    if (unpriced && method === "online") return send(res, 400, { error: "A price is not set for one of the items. Please order on WhatsApp." });

    const shipping = method === "online" ? pay.shippingRupees : 0;
    const total = unpriced ? null : subtotal + shipping;
    const row = {
      user_id: user ? user.id : null, method, status: method === "online" ? "awaiting_payment" : "new",
      items: lines, subtotal: unpriced ? null : subtotal, shipping, total, customer
    };

    let order = null;
    for (let t = 0; t < 4 && !order; t++) {
      const { data, error } = await db().from("orders").insert({ ...row, order_no: newOrderNo() }).select().single();
      if (!error) order = data; else if (!(error.code === "23505")) throw error;
    }
    if (!order) throw new Error("Could not create an order number");

    if (method === "whatsapp") return send(res, 200, { order_no: order.order_no, total });

    // online: create the Razorpay order for the verified total
    const auth = Buffer.from(pay.keyId + ":" + pay.secret).toString("base64");
    let rz;
    try {
      const r = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Basic " + auth },
        body: JSON.stringify({ amount: total * 100, currency: "INR", receipt: order.order_no, notes: { order_no: order.order_no } })
      });
      rz = await r.json();
      if (!r.ok || !rz.id) throw new Error((rz.error && rz.error.description) || "Razorpay order failed");
    } catch (e) {
      await db().from("orders").update({ status: "cancelled", note: "Payment could not be started" }).eq("id", order.id);
      return send(res, 502, { error: "We could not start the payment. Please try again or order on WhatsApp." });
    }
    await db().from("orders").update({ razorpay_order_id: rz.id }).eq("id", order.id);
    return send(res, 200, { order_no: order.order_no, total, amount: total * 100, razorpay_order_id: rz.id, key_id: pay.keyId });
  } catch (e) {
    console.error("create-order", e);
    return send(res, 500, { error: "Something went wrong. Please try again, or order on WhatsApp." });
  }
};
