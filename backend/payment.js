const crypto = require("crypto");
const Razorpay = require("razorpay");

function getPaymentGateway() {
    if (process.env.PAYMENT_TEST_ENABLED !== "true") {
    throw new Error("Test payment gateway is disabled.");
  }
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Payment gateway is not configured.");
  }

  if (!keyId.startsWith("rzp_test_")) {
    throw new Error("Only test-mode payments are enabled.");
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  });
}
function verifyPaymentSignature(orderId, paymentId, signature, secret) {
  if (
    typeof signature !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest();

  return crypto.timingSafeEqual(
    expected,
    Buffer.from(signature, "hex")
  );
}
module.exports = {
  getPaymentGateway,
  verifyPaymentSignature
};