import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminContext } from "./adminStore";
import { superAdminApi } from "../services/api";
import {
  initialNotifications,
  initialOwners,
  initialPayments,
  initialPgs,
  initialPlans,
  initialSettings,
  initialStaff,
  initialSubscriptions,
} from "../data/mockData";

const STORAGE_KEY = "stayease_super_admin_state_v1";
const TOKEN_KEY = "stayease_admin_token";

const getMonthlySpend = (template) => {
  if (template.cycle === "Yearly") return template.amount / 12;
  if (template.cycle === "Weekly") return (template.amount * 30) / 7;
  if (template.cycle === "Custom Day") {
    return (template.amount * 30) / template.durationDays;
  }
  return template.cycle === "Free Trial" ? 0 : template.amount;
};

const makeSubscriptionFromTemplate = (
  owner,
  template,
  autoRenew = true,
  paymentMode = "Paid",
  amount = template.amount
) => {
  const start = new Date();
  const renewal = new Date(start);
  renewal.setDate(renewal.getDate() + template.durationDays);
  return {
    id: `SUB-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ownerId: owner.id,
    ownerName: owner.name,
    ownerEmail: owner.email,
    planId: template.id,
    templateId: template.id,
    planName: template.name,
    cycle: template.cycle,
    durationDays: template.durationDays,
    amount,
    paymentMode,
    status: template.cycle === "Free Trial" ? "Trial" : "Active",
    startDate: start.toISOString().slice(0, 10),
    renewalDate: renewal.toISOString().slice(0, 10),
    autoRenew:
      template.cycle === "Free Trial" || paymentMode === "Free"
        ? false
        : Boolean(autoRenew),
  };
};

const makeSubscriptionPayments = (
  owner,
  amount,
  paymentMode,
  partialPaidAmount,
  method,
  gstRate
) => {
  if (paymentMode === "Free") return [];
  const entries =
    paymentMode === "Partially Paid"
      ? [
          { amount: Number(partialPaidAmount), status: "Paid" },
          {
            amount: Number(amount) - Number(partialPaidAmount),
            status: "Pending",
          },
        ]
      : [
          {
            amount: Number(amount),
            status: paymentMode === "Paid" ? "Paid" : "Pending",
          },
        ];
  return entries.map((entry, index) => {
    const uniqueCode = `${Date.now()}-${index}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    return {
      id: `PAY-${uniqueCode}`,
      invoiceNo: `INV-${new Date().getFullYear()}-${uniqueCode}`,
      ownerId: owner.id,
      ownerName: owner.name,
      pgName: "Platform Billing",
      type: "Subscription",
      method: method || "Manual",
      amount: entry.amount,
      gstAmount: Math.round((entry.amount * Number(gstRate || 0)) / 100),
      status: entry.status,
      date: new Date().toISOString().slice(0, 10),
    };
  });
};

const loadStoredState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const AdminProvider = ({ children }) => {
  const stored = useMemo(() => loadStoredState(), []);

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY) || stored?.isAuthenticated)
  );
  const [apiConnected, setApiConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState(
    stored?.currentUser ??
      stored?.staff?.find((member) => member.role === "Super Admin") ??
      initialStaff.find((member) => member.role === "Super Admin") ??
      null
  );
  const [owners, setOwners] = useState(stored?.owners ?? initialOwners);
  const [pgs, setPgs] = useState(stored?.pgs ?? initialPgs);
  const [plans, setPlans] = useState(stored?.plans ?? initialPlans);
  const [subscriptions, setSubscriptions] = useState(
    stored?.subscriptions ?? initialSubscriptions
  );
  const [subscriptionTemplates, setSubscriptionTemplates] = useState(
    stored?.subscriptionTemplates ?? []
  );
  const [payments, setPayments] = useState(stored?.payments ?? initialPayments);
  const [notifications, setNotifications] = useState(
    stored?.notifications ?? initialNotifications
  );
  const [settings, setSettings] = useState(stored?.settings ?? initialSettings);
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
    if (!token || token === "demo-super-admin-token") {
      setApiConnected(false);
      return;
    }
    try {
      const [res, meRes] = await Promise.all([
        superAdminApi.getDashboardSummary(),
        superAdminApi.getMe(),
      ]);
      if (res.data?.success && res.data?.data) {
        hydrateFromPayload(res.data.data);
        if (meRes.data?.data) setCurrentUser(meRes.data.data);
        setApiConnected(true);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setIsAuthenticated(false);
        setApiConnected(false);
      } else {
        setApiConnected(false);
      }
    }
  }, [hydrateFromPayload]);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await superAdminApi.getNotifications();
      if (res.data?.success && Array.isArray(res.data.data)) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error("Failed to refresh Super Admin notifications:", err);
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setIsAuthenticated(false);
        setApiConnected(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      const timer = setTimeout(() => {
        syncWithBackend();
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isAuthenticated, syncWithBackend]);

  useEffect(() => {
    if (!isAuthenticated || !apiConnected) return undefined;
    const interval = window.setInterval(refreshNotifications, 10000);
    return () => window.clearInterval(interval);
  }, [isAuthenticated, apiConnected, refreshNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isAuthenticated,
          currentUser,
          owners,
          pgs,
          plans,
          subscriptions,
          subscriptionTemplates,
          payments,
          notifications,
          settings,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isAuthenticated,
    currentUser,
    owners,
    pgs,
    plans,
    subscriptions,
    subscriptionTemplates,
    payments,
    notifications,
    settings,
  ]);

  // Auth actions
  const login = useCallback(
    async (email, password) => {
      if (!email?.trim() || !password?.trim()) {
        addToast("Please enter both email and password", "error");
        return false;
      }
      try {
        const res = await superAdminApi.login({ email, password });
        if (res.data?.token) {
          localStorage.setItem(TOKEN_KEY, res.data.token);
          setCurrentUser(res.data.user || null);
          setIsAuthenticated(true);
          setApiConnected(true);
          addToast("Signed in to StayEase Super Admin", "success");
          return true;
        }
      } catch (err) {
        if (err.response?.status === 401 || err.response?.status === 403) {
          addToast(
            err.response.data?.message || "Invalid credentials",
            "error"
          );
          return false;
        }
        // Network offline fallback to local demo mode
        localStorage.setItem(TOKEN_KEY, "demo-super-admin-token");
        setCurrentUser(
          initialStaff.find((member) => member.role === "Super Admin") || null
        );
        setIsAuthenticated(true);
        setApiConnected(false);
        addToast("Backend unreachable — entered offline demo mode", "info");
        return true;
      }
      return false;
    },
    [addToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setApiConnected(false);
    setCurrentUser(null);
    localStorage.removeItem(TOKEN_KEY);
    addToast("Signed out of Super Admin", "info");
  }, [addToast]);

  // Owners CRUD
  const addOwner = useCallback(
    async (data) => {
      if (
        owners.some(
          (owner) => owner.email?.toLowerCase() === data.email?.trim().toLowerCase()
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
        addToast("Select an active subscription plan before creating an owner", "error");
        return null;
      }
      try {
        if (apiConnected) {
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
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to create owner", "error");
        return null;
      }

      const newOwner = {
        id: `OWN-${Math.floor(100 + Math.random() * 900)}`,
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        address: String(data.address || "").trim(),
        city: data.city?.trim() || "",
        pgCount: Number(data.pgCount) || 0,
        planId: "",
        planName: "",
        monthlySpend: 0,
        status: data.status || "Pending",
        joinedAt: new Date().toISOString().slice(0, 10),
        gstin: data.gstin || "",
        notes: data.notes || "",
      };
      if (selectedTemplate) {
        const paymentMode =
          Number(selectedTemplate.amount) > 0
            ? data.paymentMode || "Paid"
            : "Free";
        const subscriptionAmount =
          paymentMode === "Free" ? 0 : Number(selectedTemplate.amount);
        const newSubscription = makeSubscriptionFromTemplate(
          newOwner,
          selectedTemplate,
          true,
          paymentMode,
          subscriptionAmount
        );
        newOwner.planId = selectedTemplate.id;
        newOwner.planName = selectedTemplate.name;
        newOwner.monthlySpend =
          paymentMode === "Free" ? 0 : getMonthlySpend(selectedTemplate);
        setSubscriptions((prev) => [newSubscription, ...prev]);
        if (paymentMode !== "Free") {
          const amountPaid = Number(data.partialPaidAmount);
          const paymentEntries =
            paymentMode === "Partially Paid"
              ? [
                  { amount: amountPaid, status: "Paid" },
                  {
                    amount: subscriptionAmount - amountPaid,
                    status: "Pending",
                  },
                ]
              : [
                  {
                    amount: subscriptionAmount,
                    status: paymentMode === "Paid" ? "Paid" : "Pending",
                  },
                ];
          const newPayments = paymentEntries.map((entry, index) => {
            const uniqueCode = `${Date.now()}-${index}-${Math.random()
              .toString(36)
              .slice(2, 7)}`;
            return {
              id: `PAY-${uniqueCode}`,
              invoiceNo: `INV-${new Date().getFullYear()}-${uniqueCode}`,
              ownerId: newOwner.id,
              ownerName: newOwner.name,
              pgName: "Platform Billing",
              type: "Subscription",
              method: "Manual",
              amount: entry.amount,
              gstAmount: Math.round(
                (entry.amount * Number(settings.gstRate || 0)) / 100
              ),
              status: entry.status,
              date: new Date().toISOString().slice(0, 10),
            };
          });
          setPayments((prev) => [...newPayments, ...prev]);
        }
      }
      setOwners((prev) => [newOwner, ...prev]);
      addToast(`Owner "${newOwner.name}" added`);
      addToast(
        "Offline demo: owner credentials are not stored; connect the backend to enable login.",
        "info"
      );
      return newOwner;
    },
    [apiConnected, owners, subscriptionTemplates, settings.gstRate, addToast]
  );

  const updateOwner = useCallback(
    async (id, patch) => {
      try {
        if (apiConnected) {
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
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to update owner", "error");
        return false;
      }

      setOwners((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          return { ...o, ...patch };
        })
      );
      addToast("Owner profile updated");
      return true;
    },
    [apiConnected, addToast]
  );

  const setOwnerStatus = useCallback(
    async (id, status) => {
      try {
        if (apiConnected) {
          const res = await superAdminApi.updateOwner(id, { status });
          if (res.data?.data) {
            setOwners((prev) =>
              prev.map((o) => (o.id === id ? res.data.data : o))
            );
            addToast(`Owner status set to ${status}`);
            return;
          }
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Status update failed", "error");
        return;
      }

      setOwners((prev) =>
        prev.map((o) =>
          o.id === id
              ? {
                  ...o,
                  status,
                }
            : o
        )
      );
      addToast(`Owner status set to ${status}`);
    },
    [apiConnected, addToast]
  );

  const deleteOwner = useCallback(
    async (id) => {
      try {
        if (apiConnected) {
          await superAdminApi.deleteOwner(id);
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Delete failed", "error");
        return;
      }
      setOwners((prev) => prev.filter((o) => o.id !== id));
      addToast("Owner removed", "info");
    },
    [apiConnected, addToast]
  );

  // Plans CRUD
  const savePlan = useCallback(
    async (planData) => {
      try {
        if (apiConnected) {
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
            return;
          }
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to save plan", "error");
        return;
      }

      if (planData.id) {
        setPlans((prev) =>
          prev.map((p) => (p.id === planData.id ? { ...p, ...planData } : p))
        );
        addToast(`Plan "${planData.name}" updated`);
      } else {
        const newPlan = {
          ...planData,
          id: `PLAN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          active: true,
        };
        setPlans((prev) => [...prev, newPlan]);
        addToast(`Plan "${newPlan.name}" created`);
      }
    },
    [apiConnected, addToast]
  );

  const togglePlanActive = useCallback(
    async (id) => {
      const target = plans.find((p) => p.id === id);
      if (!target) return;
      const nextActive = !target.active;

      try {
        if (apiConnected) {
          const res = await superAdminApi.updatePlan(id, { active: nextActive });
          if (res.data?.data) {
            setPlans((prev) =>
              prev.map((p) => (p.id === id ? res.data.data : p))
            );
            addToast("Plan availability updated");
            return;
          }
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to update plan", "error");
        return;
      }

      setPlans((prev) =>
        prev.map((p) => (p.id === id ? { ...p, active: nextActive } : p))
      );
      addToast("Plan availability updated");
    },
    [apiConnected, plans, addToast]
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
        if (apiConnected) {
          const res = await superAdminApi.createSubscriptionTemplate(data);
          if (res.data?.data) {
            setSubscriptionTemplates((prev) => [res.data.data, ...prev]);
            addToast(`Subscription template "${res.data.data.name}" created`);
            return res.data.data;
          }
          addToast("Failed to create subscription template", "error");
          return null;
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to create subscription template",
          "error"
        );
        return null;
      }

      const template = {
        id: `STP-${Date.now()}`,
        ...data,
        amount,
        durationDays: Number(data.durationDays),
        active: true,
        createdAt: new Date().toISOString(),
      };
      setSubscriptionTemplates((prev) => [template, ...prev]);
      addToast(`Subscription template "${template.name}" created`);
      return template;
    },
    [apiConnected, subscriptionTemplates, addToast]
  );

  const toggleSubscriptionTemplateActive = useCallback(
    async (id) => {
      const current = subscriptionTemplates.find((item) => item.id === id);
      if (!current) return false;
      const active = !current.active;
      try {
        if (apiConnected) {
          const res = await superAdminApi.updateSubscriptionTemplate(id, {
            active,
          });
          if (res.data?.data) {
            setSubscriptionTemplates((prev) =>
              prev.map((item) => (item.id === id ? res.data.data : item))
            );
            addToast(
              `Subscription template ${active ? "activated" : "archived"}`
            );
            return true;
          }
          addToast("Failed to update subscription template", "error");
          return false;
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update subscription template",
          "error"
        );
        return false;
      }
      setSubscriptionTemplates((prev) =>
        prev.map((item) => (item.id === id ? { ...item, active } : item))
      );
      addToast(`Subscription template ${active ? "activated" : "archived"}`);
      return true;
    },
    [apiConnected, subscriptionTemplates, addToast]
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
        if (apiConnected) {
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
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to add subscription",
          "error"
        );
        return false;
      }

      const amount =
        data.paymentMode === "Free" ? 0 : Number(template.amount);
      const subscription = makeSubscriptionFromTemplate(
        owner,
        template,
        true,
        data.paymentMode,
        amount
      );
      setSubscriptions((prev) => [subscription, ...prev]);
      setOwners((prev) =>
        prev.map((item) =>
          item.id === ownerId
            ? {
                ...item,
                planId: template.id,
                planName: template.name,
                monthlySpend:
                  data.paymentMode === "Free" ? 0 : getMonthlySpend(template),
              }
            : item
        )
      );
      const newPayments = makeSubscriptionPayments(
        owner,
        amount,
        data.paymentMode,
        data.partialPaidAmount,
        data.method,
        settings.gstRate
      );
      if (newPayments.length) {
        setPayments((prev) => [...newPayments, ...prev]);
      }
      addToast("Subscription added");
      return true;
    },
    [
      apiConnected,
      owners,
      subscriptionTemplates,
      subscriptions,
      settings.gstRate,
      addToast,
    ]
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
        if (apiConnected) {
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
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update subscription",
          "error"
        );
        return false;
      }

      const selectedTemplateId = patch.templateId || patch.planId;
      if (selectedTemplateId) {
        const template = subscriptionTemplates.find(
          (item) => item.id === selectedTemplateId
        );
        if (!template) {
          addToast("Select a valid subscription plan", "error");
          return false;
        }
        const owner = owners.find((item) => item.id === subscription.ownerId);
        if (!owner) {
          addToast("Owner not found for this subscription", "error");
          return false;
        }
        const replacement = makeSubscriptionFromTemplate(
          owner,
          template,
          patch.autoRenew ?? subscription.autoRenew,
          patch.paymentMode,
          patch.paymentMode === "Free" ? 0 : Number(template.amount)
        );
        setSubscriptions((prev) => [
          replacement,
          ...prev.map((item) =>
            item.id === id ? { ...item, status: "Cancelled" } : item
          ),
        ]);
        setOwners((prev) =>
          prev.map((item) =>
            item.id === subscription.ownerId
              ? {
                  ...item,
                  planId: template.id,
                  planName: template.name,
                  monthlySpend:
                    patch.paymentMode === "Free" ? 0 : getMonthlySpend(template),
                }
              : item
          )
        );
        const newPayments = makeSubscriptionPayments(
          owner,
          replacement.amount,
          patch.paymentMode,
          patch.partialPaidAmount,
          patch.method,
          settings.gstRate
        );
        if (newPayments.length) {
          setPayments((prev) => [...newPayments, ...prev]);
        }
        addToast("Subscription updated");
        return true;
      }

      setSubscriptions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
      );
      if (patch.planName) {
        const template = subscriptionTemplates.find(
          (item) => item.id === (patch.templateId || patch.planId)
        );
        setOwners((prev) =>
          prev.map((owner) =>
            owner.id === subscription.ownerId
              ? {
                  ...owner,
                  planId: patch.planId || patch.templateId,
                  planName: patch.planName,
                  monthlySpend:
                    patch.paymentMode === "Free"
                      ? 0
                      : template
                        ? getMonthlySpend(template)
                        : Number(patch.amount || 0),
                }
              : owner
          )
        );
        const newPayments = makeSubscriptionPayments(
          owners.find((owner) => owner.id === subscription.ownerId),
          patch.paymentMode === "Free" ? 0 : Number(patch.amount || 0),
          patch.paymentMode,
          patch.partialPaidAmount,
          patch.method,
          settings.gstRate
        );
        if (newPayments.length) {
          setPayments((prev) => [...newPayments, ...prev]);
        }
      }
      addToast("Subscription updated");
      return true;
    },
    [apiConnected, subscriptions, subscriptionTemplates, owners, settings.gstRate, addToast]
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
        if (apiConnected) {
          await superAdminApi.deleteSubscription(id);
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to delete subscription",
          "error"
        );
        return false;
      }

      setSubscriptions((prev) => prev.filter((item) => item.id !== id));
      addToast("Pending subscription deleted", "info");
      return true;
    },
    [apiConnected, subscriptions, addToast]
  );

  // Payments actions
  const recordPayment = useCallback(
    async (data) => {
      try {
        if (apiConnected) {
          const res = await superAdminApi.createPayment(data);
          if (res.data?.data) {
            setPayments((prev) => [res.data.data, ...prev]);
            addToast(`Payment ${res.data.data.invoiceNo} recorded`);
            if (res.data.warning) addToast(res.data.warning, "error");
            return res.data.data;
          }
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to record payment", "error");
        return null;
      }

      const owner = owners.find((o) => o.id === data.ownerId);
      const amount = Number(data.amount) || 0;
      const gstAmount = Math.round((amount * settings.gstRate) / 100);
      const newPayment = {
        id: `PAY-${Math.floor(9100 + Math.random() * 899)}`,
        invoiceNo: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
        ownerId: owner?.id || "OWN-101",
        ownerName: owner?.name || data.ownerName || "Owner",
        pgName: data.pgName || "Platform Billing",
        type: data.type || "Subscription",
        method: data.method || "Razorpay UPI",
        amount,
        gstAmount,
        status: data.status || "Paid",
        date: data.date || new Date().toISOString().slice(0, 10),
      };
      setPayments((prev) => [newPayment, ...prev]);
      addToast(`Payment ${newPayment.invoiceNo} recorded`);
      return newPayment;
    },
    [apiConnected, owners, settings.gstRate, addToast]
  );

  const updatePaymentStatus = useCallback(
    async (id, status) => {
      try {
        if (apiConnected) {
          const res = await superAdminApi.updatePayment(id, { status });
          if (res.data?.data) {
            setPayments((prev) =>
              prev.map((p) => (p.id === id ? res.data.data : p))
            );
            addToast(`Payment status updated to ${status}`);
            return;
          }
        }
      } catch (err) {
        addToast(
          err.response?.data?.message || "Failed to update payment",
          "error"
        );
        return;
      }

      setPayments((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status } : p))
      );
      addToast(`Payment status updated to ${status}`);
    },
    [apiConnected, addToast]
  );

  const updateMyProfile = useCallback(
    async (patch) => {
      if (!currentUser) {
        addToast("Your profile could not be loaded", "error");
        return false;
      }
      try {
        if (apiConnected) {
          const res = await superAdminApi.updateMe(patch);
          if (res.data?.data) {
            setCurrentUser(res.data.data);
            addToast("Profile updated in database");
            return true;
          }
          addToast("Failed to update profile", "error");
          return false;
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to update profile", "error");
        return false;
      }

      setCurrentUser((previous) => ({ ...previous, ...patch }));
      addToast("Profile updated in offline demo");
      return true;
    },
    [apiConnected, currentUser, addToast]
  );

  const changeMyPassword = useCallback(
    async (credentials) => {
      if (!currentUser) {
        addToast("Your profile could not be loaded", "error");
        return false;
      }
      if (!apiConnected) {
        addToast("Password changes require a Live DB connection", "error");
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
        addToast(err.response?.data?.message || "Failed to change password", "error");
        return false;
      }
    },
    [apiConnected, currentUser, addToast]
  );

  // Notifications
  const markNotificationRead = useCallback(
    async (id) => {
      try {
        if (apiConnected) {
          await superAdminApi.markNotificationRead(id);
        }
      } catch {
        // Optimistic update still applies
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
      );
    },
    [apiConnected]
  );

  const markAllNotificationsRead = useCallback(async () => {
    try {
      if (apiConnected) {
        await superAdminApi.markAllNotificationsRead();
      }
    } catch {
      // Optimistic update still applies
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    addToast("All notifications marked as read", "info");
  }, [apiConnected, addToast]);

  // Settings
  const saveSettings = useCallback(
    async (nextSettings) => {
      try {
        if (apiConnected) {
          const res = await superAdminApi.updateSettings(nextSettings);
          if (res.data?.data) {
            setSettings((prev) => ({ ...prev, ...res.data.data }));
            addToast("Platform settings saved to database");
            return;
          }
        }
      } catch (err) {
        addToast(err.response?.data?.message || "Failed to save settings", "error");
        return;
      }

      setSettings((prev) => ({ ...prev, ...nextSettings }));
      addToast("Platform settings saved");
    },
    [apiConnected, addToast]
  );

  const resetDemoData = useCallback(async () => {
    try {
      if (apiConnected) {
        const res = await superAdminApi.resetDemo();
        if (res.data?.data) {
          hydrateFromPayload(res.data.data);
          addToast("Database demo records restored to defaults", "info");
          return;
        }
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Reset failed", "error");
      return;
    }

    setOwners(initialOwners);
    setPgs(initialPgs);
    setPlans(initialPlans);
    setSubscriptions(initialSubscriptions);
    setSubscriptionTemplates([]);
    setPayments(initialPayments);
    setCurrentUser(initialStaff.find((member) => member.role === "Super Admin") || null);
    setNotifications(initialNotifications);
    setSettings(initialSettings);
    addToast("Demo data restored to defaults", "info");
  }, [apiConnected, hydrateFromPayload, addToast]);

  const value = {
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
    resetDemoData,
    toasts,
    addToast,
    dismissToast,
  };

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
};
