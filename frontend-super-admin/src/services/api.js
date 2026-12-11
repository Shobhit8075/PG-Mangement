import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("stayease_admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const superAdminApi = {
  login: (credentials) => apiClient.post("/api/super-admin/auth/login", credentials),
  getMe: () => apiClient.get("/api/super-admin/auth/me"),
  getDashboardSummary: () => apiClient.get("/api/super-admin/dashboard"),

  getOwners: (params) => apiClient.get("/api/super-admin/owners", { params }),
  createOwner: (payload) => apiClient.post("/api/super-admin/owners", payload),
  updateOwner: (id, payload) => apiClient.patch(`/api/super-admin/owners/${id}`, payload),
  deleteOwner: (id) => apiClient.delete(`/api/super-admin/owners/${id}`),

  getPgs: (params) => apiClient.get("/api/super-admin/pgs", { params }),
  createPg: (payload) => apiClient.post("/api/super-admin/pgs", payload),
  updatePg: (id, payload) => apiClient.patch(`/api/super-admin/pgs/${id}`, payload),
  deletePg: (id) => apiClient.delete(`/api/super-admin/pgs/${id}`),

  getPlans: () => apiClient.get("/api/super-admin/plans"),
  createPlan: (payload) => apiClient.post("/api/super-admin/plans", payload),
  updatePlan: (id, payload) => apiClient.patch(`/api/super-admin/plans/${id}`, payload),

  getSubscriptions: (params) => apiClient.get("/api/super-admin/subscriptions", { params }),
  createSubscription: (payload) => apiClient.post("/api/super-admin/subscriptions", payload),
  updateSubscription: (id, payload) =>
    apiClient.patch(`/api/super-admin/subscriptions/${id}`, payload),

  getPayments: (params) => apiClient.get("/api/super-admin/payments", { params }),
  createPayment: (payload) => apiClient.post("/api/super-admin/payments", payload),
  updatePayment: (id, payload) => apiClient.patch(`/api/super-admin/payments/${id}`, payload),

  getStaff: () => apiClient.get("/api/super-admin/staff"),
  createStaff: (payload) => apiClient.post("/api/super-admin/staff", payload),
  updateStaff: (id, payload) => apiClient.patch(`/api/super-admin/staff/${id}`, payload),

  getNotifications: () => apiClient.get("/api/super-admin/notifications"),
  markNotificationRead: (id) =>
    apiClient.patch(`/api/super-admin/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    apiClient.patch("/api/super-admin/notifications/read-all"),

  getSettings: () => apiClient.get("/api/super-admin/settings"),
  updateSettings: (payload) => apiClient.put("/api/super-admin/settings", payload),
  resetDemo: () => apiClient.post("/api/super-admin/reset-demo"),
};

export default apiClient;
