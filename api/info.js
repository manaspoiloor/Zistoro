// Tells the storefront whether online payment is available, and what the online shipping amount is.
const { send, payConfig } = require("./_lib");
module.exports = async function (req, res) {
  const p = payConfig();
  send(res, 200, { paymentsEnabled: p.enabled, shippingRupees: p.shippingRupees, keyId: p.enabled ? p.keyId : "" });
};
