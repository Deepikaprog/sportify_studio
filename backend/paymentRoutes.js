const {
  getPaymentGateway,
  verifyPaymentSignature
} = require("./payment");

function registerPaymentRoutes(app, db, requireAuth) {

  // PAYMENT CONFIGURATION STATUS
  app.get("/api/payments/config", requireAuth, (req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID;

    const enabled = Boolean(
      process.env.PAYMENT_TEST_ENABLED === "true" &&
      keyId &&
      keyId.startsWith("rzp_test_") &&
      process.env.RAZORPAY_KEY_SECRET
    );

    res.json({
      enabled,
      mode: "test",
      keyId: enabled ? keyId : null
    });
  });
  // CREATE TEST PAYMENT ORDER
  app.post("/api/payments/create-order", requireAuth, async (req, res) => {
    let connection;

    try {
      const { orderId } = req.body;
      if (typeof orderId !== "string" || !orderId) {
        return res.status(400).json({
          message: "Order ID is required."
        });
      }
      const gateway = getPaymentGateway();
      connection = await db.getConnection();
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        `SELECT * FROM orders
         WHERE order_id = ? AND user_id = ?
         FOR UPDATE`,
        [orderId, req.user.id]
      );
      const order = rows[0];
      if (!order) {
        await connection.rollback();
        return res.status(404).json({
          message: "Order not found."
        });
      }
      if (
        order.payment_method !== "razorpay" ||
        order.payment_status !== "Pending" ||
        order.status !== "Awaiting Payment"
      ) {
        await connection.rollback();
        return res.status(409).json({
          message: "Order is not eligible for payment."
        });
      }
      const amount = Math.round(Number(order.total) * 100);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid order amount.");
      }
      let gatewayOrderId = order.razorpay_order_id;
      if (!gatewayOrderId) {
        const gatewayOrder = await gateway.orders.create({
          amount,
          currency: "INR",
          receipt: `SS-${order.id}`
        });
        gatewayOrderId = gatewayOrder.id;
        await connection.execute(
          `UPDATE orders
           SET razorpay_order_id = ?
           WHERE order_id = ?`,
          [gatewayOrderId, orderId]
        );
      }
      await connection.commit();
      res.json({
        orderId,
        gatewayOrderId,
        amount,
        currency: "INR",
        mode: "test"
      });
    } catch (error) {
      if (connection) {
        await connection.rollback();
      }
      console.error("Payment order creation failed:", error.message);
      res.status(503).json({
        message: "Unable to create payment order."
      });
    } finally {
      if (connection) {
        connection.release();
      }
    }
  });
  // VERIFY TEST PAYMENT
  app.post("/api/payments/verify", requireAuth, async (req, res) => {
    try {
      const { orderId, paymentId, signature } = req.body;
      if (
        typeof orderId !== "string" ||
        typeof paymentId !== "string" ||
        typeof signature !== "string"
      ) {
        return res.status(400).json({
          message: "Invalid payment details."
        });
      }
      const [rows] = await db.execute(
        `SELECT * FROM orders
         WHERE order_id = ? AND user_id = ?`,
        [orderId, req.user.id]
      );
      const order = rows[0];
      if (!order || !order.razorpay_order_id ||
        order.payment_method !== "razorpay") {
          return res.status(404).json({
            message: "Payment order not found."
          });
      }
      const gateway = getPaymentGateway();
      const valid = verifyPaymentSignature(
        order.razorpay_order_id,
        paymentId,
        signature,
        process.env.RAZORPAY_KEY_SECRET
      );
      if (!valid) {
        return res.status(400).json({
          message: "Payment verification failed."
        });
      }
      if (
        order.payment_status === "Paid" &&
        order.razorpay_payment_id === paymentId
      ) {
        return res.json({
          message: "Payment already verified.",
          verified: true
        });
      }
      const payment = await gateway.payments.fetch(paymentId);
      if (
        payment.order_id !== order.razorpay_order_id ||
        payment.amount !== Math.round(Number(order.total) * 100) ||
        payment.currency !== "INR" ||
        payment.status !== "captured"
      ) {
        return res.status(409).json({
          message: "Payment is not confirmed."
        });
      }
      const [result] = await db.execute(
        `UPDATE orders
         SET payment_status = 'Paid',
             status = 'Order Placed',
             razorpay_payment_id = ?,
             paid_at = NOW()
         WHERE order_id = ?
           AND user_id = ?
           AND razorpay_order_id = ?
           AND payment_method = 'razorpay'
           AND payment_status = 'Pending'
           AND status = 'Awaiting Payment'`,
        [paymentId, orderId, req.user.id,
         order.razorpay_order_id]
      );
      if (result.affectedRows === 0) {
        return res.status(409).json({
          message: "Order payment status has changed."
        });
      }
      res.json({
        message: "Test payment verified successfully!",
        verified: true
      });
    } catch (error) {
      console.error("Payment verification failed:", error.message);
      res.status(500).json({
        message: "Unable to verify payment."
      });
    }
  });
}
module.exports = { registerPaymentRoutes };