const crypto = require("crypto");
const assert = require("node:assert/strict");
const { verifyPaymentSignature } = require("./payment");

const secret = "local-test-secret";
const orderId = "mock_order_123";
const paymentId = "mock_payment_456";

const signature = crypto
  .createHmac("sha256", secret)
  .update(`${orderId}|${paymentId}`)
  .digest("hex");

assert.equal(
  verifyPaymentSignature(
    orderId, paymentId, signature, secret
  ),
  true
);

assert.equal(
  verifyPaymentSignature(
    orderId, paymentId, "invalid_signature", secret
  ),
  false
);

assert.equal(
  verifyPaymentSignature(
    orderId, "changed_payment", signature, secret
  ),
  false
);

console.log("All 3 signature verification tests passed!");