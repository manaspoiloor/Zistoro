// Shared helpers for the serverless API routes (files starting with _ are not exposed as routes).
const crypto = require("crypto");
let override = null;

function db() {
  if (override) return override;
  const { createClient } = require("@supabase/supabase-js");
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
  return createClient(url, key, { auth: { persistSession: false } });
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

function rawBody(req) {
  return new Promise((ok, no) => { let d = ""; req.on("data", c => d += c); req.on("end", () => ok(d)); req.on("error", no); });
}

async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  try { return JSON.parse((await rawBody(req)) || "{}"); } catch (e) { return {}; }
}

async function userFrom(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  return error || !data ? null : data.user;
}

const hmac = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("hex");
function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Online payments are on only when Razorpay keys AND a shipping amount for online orders are set.
// ONLINE_SHIPPING_RUPEES is a business decision: 0 means no separate shipping charge on online orders.
function payConfig() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET, ship = process.env.ONLINE_SHIPPING_RUPEES;
  const shipOk = ship !== undefined && ship !== "" && Number.isFinite(Number(ship)) && Number(ship) >= 0;
  return { enabled: !!(id && secret && shipOk), keyId: id || "", secret: secret || "", shippingRupees: shipOk ? Math.round(Number(ship)) : 0 };
}

module.exports = { db, send, body, rawBody, userFrom, hmac, safeEq, payConfig, __test: { setDb: c => { override = c; } } };
