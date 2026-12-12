import { apiRequest } from "./apiClient";

export const adminApi = {
  getProducts(signal) {
    return apiRequest("/api/admin/products", { signal });
  },

  updateProduct(productId, data) {
    return apiRequest(
      `/api/admin/products/${encodeURIComponent(productId)}`,
     {
       method: "PATCH",
       body: data
      }
    );
  },
  getDashboard(signal) {
    return apiRequest("/api/admin/dashboard", { signal });
  },

  updateOrderStatus(orderId, status) {
    return apiRequest(
      `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: "PATCH",
        body: { status }
      }
    );
  },

  getCustomers(search = "", page = 1, signal) {
    const params = new URLSearchParams({
      search,
      page: String(page)
    });

    return apiRequest(
      `/api/admin/customers?${params.toString()}`,
      { signal }
    );
  },

  getCustomerOrders(customerId, signal) {
    return apiRequest(
      `/api/admin/customers/${encodeURIComponent(customerId)}/orders`,
      { signal }
    );
  }
};