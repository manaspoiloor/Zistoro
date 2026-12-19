// Called by the browser right after Razorpay checkout succeeds. Verifies Razorpay's signature, then marks the order paid.
const { db, send, body, userFrom, hmac, safeEq, payConfig } = require("./_lib");

module.exports = async function (req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const pay = payConfig();
    if (!pay.enabled) return send(res, 400, { error: "Online payment is not available." });
    const user = await userFrom(req);
    if (!user) return send(res, 401, { error: "Please sign in." });
    const b = await body(req);
    const oid = String(b.razorpay_order_id || ""), pid = String(b.razorpay_payment_id || ""), sig = String(b.razorpay_signature || "");
    if (!oid || !pid || !sig) return send(res, 400, { error: "Missing payment details." });
    if (!safeEq(hmac(pay.secret, oid + "|" + pid), sig)) return send(res, 400, { error: "Payment could not be verified." });

    const { data: order, error } = await db().from("orders").select("id,order_no,user_id,status").eq("razorpay_order_id", oid).maybeSingle();
    if (error) throw error;
    if (!order || order.user_id !== user.id) return send(res, 404, { error: "Order not found." });
    const { error: re } = await db().rpc("mark_order_paid", { p_order: order.id, p_payment: pid });
    if (re) throw re;
    return send(res, 200, { ok: true, order_no: order.order_no });
  } catch (e) {
    console.error("verify-payment", e);
    return send(res, 500, { error: "Could not confirm the payment. If money was deducted, please message us on WhatsApp with your order number." });
  }
};
