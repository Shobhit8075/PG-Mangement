import { useCallback, useEffect, useState } from "react";
import { AdminContext } from "./adminStore";
import { superAdminApi } from "../services/api";

const TOKEN_KEY = "stayease_admin_token";

const DEFAULT_SETTINGS = {
  platformName: "ParadisePG",
  supportEmail: "",
  supportPhone: "",
  companyAddress: "",
  maintenanceMode: false,
};

export const AdminProvider = ({ children }) => {
  const [authChecking, setAuthChecking] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [owners, setOwners] = useState([]);
  const [pgs, setPgs] = useState([]);
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionTemplates, setSubscriptionTemplates] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearSessionState = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setIsAuthenticated(false);
    setApiConnected(false);
    setCurrentUser(null);
    setOwners([]);
    setPgs([]);
    setPlans([]);
    setSubscriptions([]);
    setSubscriptionTemplates([]);
    setPayments([]);
    setNotifications([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const hydrateFromPayload = useCallback((data) => {
    if (!data) return;
    if (Array.isArray(data.owners)) setOwners(data.owners);
    if (Array.isArray(data.pgs)) setPgs(data.pgs);
    if (Array.isArray(data.plans)) setPlans(data.plans);
    if (Array.isArray(data.subscriptions)) setSubscriptions(data.subscriptions);
    if (Array.isArray(data.subscriptionTemplates)) {
      setSubscriptionTemplates(data.subscriptionTemplates);
    }
    if (Array.isArray(data.payments)) setPayments(data.payments);
    if (data.currentUser) setCurrentUser(data.currentUser);
    if (Array.isArray(data.notifications)) setNotifications(data.notifications);
    if (data.settings && Object.keys(data.settings).length > 0) {
      setSettings((prev) => ({ ...prev, ...data.settings }));
    }
  }, []);

  const syncWithBackend = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      clearSessionState();
      setAuthChecking(false);
      return false;
    }
    try {
      const [res, meRes] = await Promise.all([
        superAdminApi.getDashboardSummary(),
        superAdminApi.getMe(),
      ]);
      if (res.data?.success && res.data?.data && meRes.data?.data) {
        hydrateFromPayload(res.data.data);
        setCurrentUser(meRes.data.data);
        setIsAuthenticated(true);
        setApiConnected(true);
        return true;
      }
      clearSessionState();
      return false;
    } catch {
      clearSessionState();
      return false;
    } finally {
      setAuthChecking(false);
    }
  }, [clearSessionState, hydrateFromPayload]);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await superAdminApi.getNotifications();
      if (res.data?.success && Array.isArray(res.data.data)) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error("Failed to refresh Super Admin notifications:", err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        clearSessionState();
      }
    }
  }, [clearSessionState]);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;
    const timer = window.setTimeout(() => {
      syncWithBackend();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [syncWithBackend]);

  useEffect(() => {
    if (!isAuthenticated || !apiConnected) return undefined;
    const interval = window.setInterval(refreshNotifications, 10000);
    return () => window.clearInterval(interval);
  }, [isAuthenticated, apiConnected, refreshNotifications]);

  // Auth actions — strictly authenticated against online database/backend
  const login = useCallback(
    async (email, password) => {
      if (!email?.trim() || !password) {
        addToast("Please enter both email and password", "error");
        return false;
      }
      try {
        const res = await superAdminApi.login({
          email: email.trim(),
          password,
        });
        if (!res.data?.success || !res.data?.token || !res.data?.user) {
          addToast(res.data?.message || "Authentication failed", "error");
          return false;
        }
        localStorage.setItem(TOKEN_KEY, res.data.token);
        const synced = await syncWithBackend();
        if (!synced) {
          addToast("Unable to verify session with server", "error");
          return false;
        }
        addToast("Signed in to Super Admin", "success");
        return true;
      } catch (err) {
        clearSessionState();
        addToast(
          err.response?.data?.message ||
            "Unable to authenticate with server. Please check your credentials and connection.",
          "error"
        );
        return false;
      }
    },
    [addToast, clearSessionState, syncWithBackend]
  );

  const logout = useCallback(() => {
    clearSessionState();
    addToast("Signed out of Super Admin", "info");
  }, [clearSessionState, addToast]);

  // Owners CRUD
  const addOwner = useCallback(
    async (data) => {
      if (
        owners.some(
          (owner) =>
            owner.email?.toLowerCase() === data.email?.trim().toLowerCase()
        )
      ) {
        addToast("An owner with this email already exists", "error");
        return null;
      }
      const selectedTemplate = subscriptionTemplates.find(
        (template) =>
          template.id === data.subscriptionTemplateId && template.active
      );
      if (!selectedTemplate) {
        addToast(
          "Select an active subscription plan before creating an owner",
          "error"
        );
        return null;
      }
      try {
        const res = await superAdminApi.createOwner(data);
        if (res.data?.data) {
          setOwners((prev) => [res.data.data, ...prev]);
          if (res.data.subscription) {
            setSubscriptions((prev) => [res.data.subscription, ...prev]);
          }
          if (Array.isArray(res.data.payments) && res.data.payments.length) {
            setPayments((prev) => [...res.data.payments, ...prev]);
          }
          addToast(`Owner "${res.data.data.name}" added`);
          if (res.data.warning) addToast(res.data.warning, "error");
          return res.data.data;
        }
        addToast("Failed to create owner", "error");
        return null;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to create owner",
          "error"
        );
        return null;
      }
    },
    [owners, subscriptionTemplates, addToast]
  );

  const updateOwner = useCallback(
    async (id, patch) => {
      try {
        const res = await superAdminApi.updateOwner(id, patch);
        if (res.data?.data) {
          setOwners((prev) =>
            prev.map((o) => (o.id === id ? res.data.data : o))
          );
          addToast("Owner profile updated");
          return true;
        }
        addToast("Failed to update owner", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update owner",
          "error"
        );
        return false;
      }
    },
    [addToast]
  );

  const setOwnerStatus = useCallback(
    async (id, status) => {
      try {
        const res = await superAdminApi.updateOwner(id, { status });
        if (res.data?.data) {
          setOwners((prev) =>
            prev.map((o) => (o.id === id ? res.data.data : o))
          );
          addToast(`Owner status set to ${status}`);
          return true;
        }
        addToast("Status update failed", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Status update failed",
          "error"
        );
        return false;
      }
    },
    [addToast]
  );

  const deleteOwner = useCallback(
    async (id) => {
      try {
        await superAdminApi.deleteOwner(id);
        setOwners((prev) => prev.filter((o) => o.id !== id));
        addToast("Owner removed", "info");
        return true;
      } catch (err) {
        addToast(err.response?.data?.message || "Delete failed", "error");
        return false;
      }
    },
    [addToast]
  );

  // Plans CRUD
  const savePlan = useCallback(
    async (planData) => {
      try {
        const res = planData.id
          ? await superAdminApi.updatePlan(planData.id, planData)
          : await superAdminApi.createPlan(planData);
        if (res.data?.data) {
          if (planData.id) {
            setPlans((prev) =>
              prev.map((p) => (p.id === planData.id ? res.data.data : p))
            );
            addToast(`Plan "${res.data.data.name}" updated`);
          } else {
            setPlans((prev) => [...prev, res.data.data]);
            addToast(`Plan "${res.data.data.name}" created`);
          }
          return true;
        }
        return false;
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to save plan", "error");
        return false;
      }
    },
    [addToast]
  );

  const togglePlanActive = useCallback(
    async (id) => {
      const target = plans.find((p) => p.id === id);
      if (!target) return false;
      const nextActive = !target.active;
      try {
        const res = await superAdminApi.updatePlan(id, { active: nextActive });
        if (res.data?.data) {
          setPlans((prev) =>
            prev.map((p) => (p.id === id ? res.data.data : p))
          );
          addToast("Plan availability updated");
          return true;
        }
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update plan",
          "error"
        );
        return false;
      }
    },
    [plans, addToast]
  );

  const createSubscriptionTemplate = useCallback(
    async (data) => {
      const normalizedName = data.name.trim().toLowerCase();
      const amount = data.cycle === "Free Trial" ? 0 : Number(data.amount);
      if (
        subscriptionTemplates.some(
          (template) =>
            template.name.trim().toLowerCase() === normalizedName &&
            Number(template.amount) === amount
        )
      ) {
        addToast(
          "A subscription template with this name and amount already exists",
          "error"
        );
        return null;
      }

      try {
        const res = await superAdminApi.createSubscriptionTemplate(data);
        if (res.data?.data) {
          setSubscriptionTemplates((prev) => [res.data.data, ...prev]);
          addToast(`Subscription template "${res.data.data.name}" created`);
          return res.data.data;
        }
        addToast("Failed to create subscription template", "error");
        return null;
      } catch (err) {
        addToast(
          err.response?.data?.message ||
            "Failed to create subscription template",
          "error"
        );
        return null;
      }
    },
    [subscriptionTemplates, addToast]
  );

  const toggleSubscriptionTemplateActive = useCallback(
    async (id) => {
      const current = subscriptionTemplates.find((item) => item.id === id);
      if (!current) return false;
      const active = !current.active;
      try {
        const res = await superAdminApi.updateSubscriptionTemplate(id, {
          active,
        });
        if (res.data?.data) {
          setSubscriptionTemplates((prev) =>
            prev.map((item) => (item.id === id ? res.data.data : item))
          );
          addToast(
            `Subscription template ${active ? "activated" : "deactivated"}`
          );
          return true;
        }
        addToast("Failed to update subscription template", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message ||
            "Failed to update subscription template",
          "error"
        );
        return false;
      }
    },
    [subscriptionTemplates, addToast]
  );

  // Subscriptions actions
  const createSubscription = useCallback(
    async (ownerId, data) => {
      const owner = owners.find((item) => item.id === ownerId);
      const template = subscriptionTemplates.find(
        (item) => item.id === data.templateId && item.active
      );
      if (!owner || !template) {
        addToast("Select an owner and an active subscription plan", "error");
        return false;
      }
      if (
        subscriptions.some(
          (item) =>
            item.ownerId === ownerId &&
            ["Active", "Trial", "Pending"].includes(item.status)
        )
      ) {
        addToast("This owner already has another active subscription", "error");
        return false;
      }

      try {
        const res = await superAdminApi.createSubscription({
          ...data,
          ownerId,
        });
        if (res.data?.data) {
          setSubscriptions((prev) => [res.data.data, ...prev]);
          if (Array.isArray(res.data.payments) && res.data.payments.length) {
            setPayments((prev) => [...res.data.payments, ...prev]);
          }
          if (res.data.owner) {
            setOwners((prev) =>
              prev.map((item) => (item.id === ownerId ? res.data.owner : item))
            );
          }
          addToast("Subscription added");
          if (res.data.warning) addToast(res.data.warning, "error");
          return true;
        }
        addToast("Failed to add subscription", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to add subscription",
          "error"
        );
        return false;
      }
    },
    [owners, subscriptionTemplates, subscriptions, addToast]
  );

  const updateSubscription = useCallback(
    async (id, patch) => {
      const subscription = subscriptions.find((item) => item.id === id);
      if (!subscription) {
        addToast("Subscription not found", "error");
        return false;
      }
      const startsCurrentSubscription =
        patch.templateId ||
        patch.planId ||
        ["Active", "Trial", "Pending"].includes(patch.status);
      if (
        startsCurrentSubscription &&
        subscriptions.some(
          (item) =>
            item.id !== id &&
            item.ownerId === subscription.ownerId &&
            ["Active", "Trial", "Pending"].includes(item.status)
        )
      ) {
        addToast("This owner already has another active subscription", "error");
        return false;
      }
      try {
        const res = await superAdminApi.updateSubscription(id, patch);
        if (res.data?.data) {
          setSubscriptions((prev) =>
            res.data.previousSubscription
              ? [
                  res.data.data,
                  ...prev.map((s) =>
                    s.id === id ? res.data.previousSubscription : s
                  ),
                ]
              : prev.map((s) => (s.id === id ? res.data.data : s))
          );
          if (res.data.owner) {
            setOwners((prev) =>
              prev.map((owner) =>
                owner.id === res.data.owner.id ? res.data.owner : owner
              )
            );
          }
          if (Array.isArray(res.data.payments) && res.data.payments.length) {
            setPayments((prev) => [...res.data.payments, ...prev]);
          }
          addToast("Subscription updated");
          return true;
        }
        addToast("Failed to update subscription", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update subscription",
          "error"
        );
        return false;
      }
    },
    [subscriptions, addToast]
  );

  const deleteSubscription = useCallback(
    async (id) => {
      const subscription = subscriptions.find((item) => item.id === id);
      if (!subscription) {
        addToast("Subscription not found", "error");
        return false;
      }
      if (subscription.status !== "Pending") {
        addToast("Only pending subscriptions can be deleted", "error");
        return false;
      }

      try {
        await superAdminApi.deleteSubscription(id);
        setSubscriptions((prev) => prev.filter((item) => item.id !== id));
        addToast("Pending subscription deleted", "info");
        return true;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to delete subscription",
          "error"
        );
        return false;
      }
    },
    [subscriptions, addToast]
  );

  // Payments actions
  const recordPayment = useCallback(
    async (data) => {
      try {
        const res = await superAdminApi.createPayment(data);
        if (res.data?.data) {
          setPayments((prev) => [res.data.data, ...prev]);
          addToast(`Payment ${res.data.data.invoiceNo} recorded`);
          if (res.data.warning) addToast(res.data.warning, "error");
          return res.data.data;
        }
        return null;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to record payment",
          "error"
        );
        return null;
      }
    },
    [addToast]
  );

  const updatePaymentStatus = useCallback(
    async (id, status) => {
      try {
        const res = await superAdminApi.updatePayment(id, { status });
        if (res.data?.data) {
          setPayments((prev) =>
            prev.map((p) => (p.id === id ? res.data.data : p))
          );
          addToast(`Payment status updated to ${status}`);
          return true;
        }
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update payment",
          "error"
        );
        return false;
      }
    },
    [addToast]
  );

  const updateMyProfile = useCallback(
    async (patch) => {
      if (!currentUser) {
        addToast("Your profile could not be loaded", "error");
        return false;
      }
      try {
        const res = await superAdminApi.updateMe(patch);
        if (res.data?.data) {
          setCurrentUser(res.data.data);
          addToast("Profile updated in database");
          return true;
        }
        addToast("Failed to update profile", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update profile",
          "error"
        );
        return false;
      }
    },
    [currentUser, addToast]
  );

  const changeMyPassword = useCallback(
    async (credentials) => {
      if (!currentUser) {
        addToast("Your profile could not be loaded", "error");
        return false;
      }
      try {
        const res = await superAdminApi.changeMyPassword(credentials);
        if (res.data?.success) {
          addToast(res.data.message || "Password changed successfully");
          return true;
        }
        addToast(res.data?.message || "Failed to change password", "error");
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to change password",
          "error"
        );
        return false;
      }
    },
    [currentUser, addToast]
  );

  // Notifications
  const markNotificationRead = useCallback(async (id) => {
    try {
      await superAdminApi.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
      );
    } catch {
      // Keep notification state unchanged on failure
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await superAdminApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
      addToast("All notifications marked as read", "info");
    } catch {
      addToast("Failed to update notifications", "error");
    }
  }, [addToast]);

  // Settings
  const saveSettings = useCallback(
    async (nextSettings) => {
      try {
        const res = await superAdminApi.updateSettings(nextSettings);
        if (res.data?.data) {
          setSettings((prev) => ({ ...prev, ...res.data.data }));
          addToast("Platform settings saved to database");
          return true;
        }
        return false;
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to save settings",
          "error"
        );
        return false;
      }
    },
    [addToast]
  );

  const value = {
    authChecking,
    isAuthenticated,
    apiConnected,
    currentUser,
    syncWithBackend,
    login,
    logout,
    owners,
    addOwner,
    updateOwner,
    setOwnerStatus,
    deleteOwner,
    pgs,
    plans,
    savePlan,
    togglePlanActive,
    subscriptions,
    subscriptionTemplates,
    createSubscriptionTemplate,
    toggleSubscriptionTemplateActive,
    createSubscription,
    updateSubscription,
    deleteSubscription,
    payments,
    recordPayment,
    updatePaymentStatus,
    updateMyProfile,
    changeMyPassword,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    settings,
    saveSettings,
    toasts,
    addToast,
    dismissToast,
  };

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
};
