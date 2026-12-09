import { apiRequest } from "./apiClient";

export const paymentApi = {
  getConfig() {
    return apiRequest("/api/payments/config");
  },

  createOrder(orderId) {
    return apiRequest("/api/payments/create-order", {
      method: "POST",
      body: { orderId }
    });
  },

  verifyPayment(orderId, paymentId, signature) {
    return apiRequest("/api/payments/verify", {
      method: "POST",
      body: {
        orderId,
        paymentId,
        signature
      }
    });
  }
};