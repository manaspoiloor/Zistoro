// Backup path: Razorpay tells the server about a successful payment even if the customer closed the tab.
// Setup: Razorpay Dashboard -> Settings -> Webhooks -> URL https://YOUR-DOMAIN/api/razorpay-webhook,
// events "payment.captured" and "order.paid", secret = RAZORPAY_WEBHOOK_SECRET.
const { db, send, rawBody, hmac, safeEq } = require("./_lib");

module.exports = async function (req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return send(res, 400, { error: "Webhook secret is not set" });
    const raw = typeof req.body === "string" ? req.body : (req.body && typeof req.body === "object" && !req.readable ? JSON.stringify(req.body) : await rawBody(req));
    if (!safeEq(hmac(secret, raw), String(req.headers["x-razorpay-signature"] || ""))) return send(res, 400, { error: "Bad signature" });
    const ev = JSON.parse(raw || "{}");
    if (ev.event === "payment.captured" || ev.event === "order.paid") {
      const pay = ev.payload && ev.payload.payment && ev.payload.payment.entity;
      const oid = pay && pay.order_id;
      if (oid) {
        const { data: order } = await db().from("orders").select("id").eq("razorpay_order_id", oid).maybeSingle();
        if (order) await db().rpc("mark_order_paid", { p_order: order.id, p_payment: pay.id || null });
      }
    }
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error("webhook", e);
    return send(res, 500, { error: "error" });
  }
};
module.exports.config = { api: { bodyParser: false } };
