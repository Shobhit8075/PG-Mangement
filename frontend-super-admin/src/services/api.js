import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:3000"
)
  .replace(/\/api\/?$/i, "")
  .replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("stayease_admin_token");
  const isOwnerRequest = config.url?.startsWith("/api/owner/");
  if (token && !isOwnerRequest) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const superAdminApi = {
  login: (credentials) => apiClient.post("/api/super-admin/auth/login", credentials),
  getMe: () => apiClient.get("/api/super-admin/auth/me"),
  updateMe: (payload) => apiClient.patch("/api/super-admin/auth/me", payload),
  changeMyPassword: (payload) =>
    apiClient.patch("/api/super-admin/auth/me/password", payload),
  getDashboardSummary: () => apiClient.get("/api/super-admin/dashboard"),

  getOwners: (params) => apiClient.get("/api/super-admin/owners", { params }),
  createOwner: (payload) => apiClient.post("/api/super-admin/owners", payload),
  updateOwner: (id, payload) => apiClient.patch(`/api/super-admin/owners/${id}`, payload),
  deleteOwner: (id) => apiClient.delete(`/api/super-admin/owners/${id}`),

  getPlans: () => apiClient.get("/api/super-admin/plans"),
  createPlan: (payload) => apiClient.post("/api/super-admin/plans", payload),
  updatePlan: (id, payload) => apiClient.patch(`/api/super-admin/plans/${id}`, payload),

  getSubscriptions: (params) => apiClient.get("/api/super-admin/subscriptions", { params }),
  getSubscriptionTemplates: () =>
    apiClient.get("/api/super-admin/subscription-templates"),
  createSubscriptionTemplate: (payload) =>
    apiClient.post("/api/super-admin/subscription-templates", payload),
  createSubscription: (payload) =>
    apiClient.post("/api/super-admin/subscriptions", payload),
  updateSubscriptionTemplate: (id, payload) =>
    apiClient.patch(`/api/super-admin/subscription-templates/${id}`, payload),
  updateSubscription: (id, payload) =>
    apiClient.patch(`/api/super-admin/subscriptions/${id}`, payload),
  deleteSubscription: (id) => apiClient.delete(`/api/super-admin/subscriptions/${id}`),

  getPayments: (params) => apiClient.get("/api/super-admin/payments", { params }),
  createPayment: (payload) => apiClient.post("/api/super-admin/payments", payload),
  updatePayment: (id, payload) => apiClient.patch(`/api/super-admin/payments/${id}`, payload),

  getNotifications: () => apiClient.get("/api/super-admin/notifications"),
  markNotificationRead: (id) =>
    apiClient.patch(`/api/super-admin/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    apiClient.patch("/api/super-admin/notifications/read-all"),

  getSupportTickets: () => apiClient.get("/api/super-admin/support-tickets"),
  markSupportTicketRead: (id) =>
    apiClient.patch(`/api/super-admin/support-tickets/${id}/read`),
  updateSupportTicket: (id, payload) =>
    apiClient.patch(`/api/super-admin/support-tickets/${id}`, payload),

  getSettings: () => apiClient.get("/api/super-admin/settings"),
  updateSettings: (payload) => apiClient.put("/api/super-admin/settings", payload),
  resetDemo: () => apiClient.post("/api/super-admin/reset-demo"),

};

export const ownerApi = {
  login: (identifier, password) =>
    apiClient.post("/api/owner/auth/login", { identifier, password }),
  getMe: (token) =>
    apiClient.get("/api/owner/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export default apiClient;
