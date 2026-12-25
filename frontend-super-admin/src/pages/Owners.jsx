import { useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Eye,
  ArrowLeft,
  UserRound,
  CheckCircle,
  Ban,
  MapPin,
  Phone,
  Mail,
  Building2,
  CalendarDays,
  CreditCard,
  ReceiptText,
  Printer,
  CalendarPlus,
  ArrowRightLeft,
  Clock3,
  Loader2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import ThemedDropdown from "../components/ThemedDropdown";
import Modal from "../components/Modal";
import InvoiceModal from "../components/InvoiceModal";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { exportToCSV, formatDate, formatINR } from "../utils/formatters";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  address: "",
  subscriptionTemplateId: "",
  paymentMode: "Paid",
  partialPaidAmount: "",
  status: "Active",
  gstin: "",
  notes: "",
};

const Owners = () => {
  const {
    owners,
    pgs,
    plans,
    subscriptionTemplates,
    subscriptions,
    payments,
    settings,
    addOwner,
    updateOwner,
    createSubscription,
    updateSubscription,
    setOwnerStatus,
    addToast,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [subscriptionAction, setSubscriptionAction] = useState(null);
  const [extensionDays, setExtensionDays] = useState("30");
  const [changeTemplateId, setChangeTemplateId] = useState("");
  const [subscriptionPaymentMode, setSubscriptionPaymentMode] = useState("Unpaid");
  const [partialPaidAmount, setPartialPaidAmount] = useState("");
  const [subscriptionPaymentMethod, setSubscriptionPaymentMethod] = useState("Cash");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedOwnerId = searchParams.get("ownerId");
  const fromSource = searchParams.get("from");
  const setSelectedOwnerId = (ownerId) => {
    if (ownerId) {
      setSearchParams({ ownerId });
    } else {
      setSearchParams({});
    }
  };
  const [invoicePayment, setInvoicePayment] = useState(null);
  const [pendingAction, setPendingAction] = useState("");
  const actionInProgress = useRef(false);

  const runAction = async (action, callback) => {
    if (actionInProgress.current) return null;
    actionInProgress.current = true;
    setPendingAction(action);
    try {
      return await callback();
    } finally {
      actionInProgress.current = false;
      setPendingAction("");
    }
  };

  const locations = useMemo(
    () => [
      "All",
      ...Array.from(new Set(owners.map((owner) => owner.address || owner.city).filter(Boolean))).sort(),
    ],
    [owners]
  );
  const activeSubscriptionTemplates = useMemo(
    () => subscriptionTemplates.filter((template) => template.active),
    [subscriptionTemplates]
  );
  const selectedTemplate = activeSubscriptionTemplates.find(
    (template) => template.id === form.subscriptionTemplateId
  );

  const filteredOwners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return owners.filter((o) => {
      const matchesQuery =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        (o.address || o.city || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const matchesLocation =
        locationFilter === "All" ||
        (o.address || o.city || "") === locationFilter;
      return matchesQuery && matchesStatus && matchesLocation;
    });
  }, [owners, search, statusFilter, locationFilter]);

  const counts = useMemo(
    () => ({
      total: owners.length,
      active: owners.filter((o) => o.status === "Active").length,
      suspended: owners.filter((o) => o.status === "Suspended").length,
    }),
    [owners]
  );

  const selectedOwner = useMemo(
    () => owners.find((o) => o.id === selectedOwnerId) || null,
    [owners, selectedOwnerId]
  );

  const selectedOwnerPgs = useMemo(
    () =>
      selectedOwner
        ? pgs.filter((pg) => pg.ownerId === selectedOwner.id)
        : [],
    [pgs, selectedOwner]
  );

  const selectedOwnerSubscriptions = useMemo(
    () =>
      selectedOwner
        ? subscriptions
            .filter((subscription) => subscription.ownerId === selectedOwner.id)
            .sort((a, b) =>
              String(b.startDate || "").localeCompare(String(a.startDate || ""))
            )
        : [],
    [subscriptions, selectedOwner]
  );
  const selectedOwnerCurrentSubscription = useMemo(
    () =>
      selectedOwnerSubscriptions.find((subscription) =>
        ["Active", "Trial", "Pending"].includes(subscription.status)
      ) || null,
    [selectedOwnerSubscriptions]
  );

  const selectedOwnerPayments = useMemo(
    () =>
      selectedOwner
        ? payments
            .filter(
              (payment) =>
                payment.ownerId === selectedOwner.id ||
                (!payment.ownerId && payment.ownerName === selectedOwner.name)
            )
            .sort((a, b) =>
              String(b.date || "").localeCompare(String(a.date || ""))
            )
        : [],
    [payments, selectedOwner]
  );

  const selectedOwnerPlan = useMemo(
    () =>
      selectedOwner
        ? plans.find(
            (plan) =>
              plan.id ===
              (selectedOwnerCurrentSubscription?.planId || selectedOwner.planId)
          ) ||
          plans.find((plan) => plan.name === selectedOwner.planName) ||
          null
        : null,
    [plans, selectedOwner, selectedOwnerCurrentSubscription]
  );
  const selectedOwnerSubscriptionTemplate = useMemo(
    () =>
      selectedOwnerCurrentSubscription
        ? subscriptionTemplates.find(
            (template) =>
              template.id === selectedOwnerCurrentSubscription.templateId ||
              template.id === selectedOwnerCurrentSubscription.planId ||
              template.name === selectedOwnerCurrentSubscription.planName
          )
        : null,
    [selectedOwnerCurrentSubscription, subscriptionTemplates]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEditModal = (owner) => {
    setEditingId(owner.id);
    setForm({
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      address: owner.address || owner.city || "",
      status: owner.status,
      gstin: owner.gstin || "",
      notes: owner.notes || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      addToast("Full name, email address, and phone number are required", "error");
      return;
    }
    if (!editingId && form.password.trim() && form.password.length < 8) {
      addToast("Password must be at least 8 characters", "error");
      return;
    }
    if (!editingId && !form.subscriptionTemplateId) {
      addToast("Select a subscription plan before creating an owner", "error");
      return;
    }
    if (
      !editingId &&
      form.subscriptionTemplateId &&
      !activeSubscriptionTemplates.some(
        (template) => template.id === form.subscriptionTemplateId
      )
    ) {
      addToast("Please select an active subscription plan", "error");
      return;
    }
    if (
      !editingId &&
      form.paymentMode === "Partially Paid" &&
      (!Number(form.partialPaidAmount) ||
        Number(form.partialPaidAmount) <= 0 ||
        Number(form.partialPaidAmount) >= Number(selectedTemplate?.amount || 0))
    ) {
      addToast("Enter a partial amount greater than zero and less than the plan price", "error");
      return;
    }
    const saved = await runAction("save-owner", () =>
      editingId
        ? updateOwner(editingId, {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            status: form.status,
            gstin: form.gstin.trim(),
            notes: form.notes.trim(),
          })
        : addOwner({
            ...form,
            address: form.address.trim(),
            subscriptionTemplateId: form.subscriptionTemplateId || undefined,
            partialPaidAmount: Number(form.partialPaidAmount) || undefined,
          })
    );
    if (!saved) return;
    setModalOpen(false);
  };

  const openExtendSubscription = () => {
    setExtensionDays(String(selectedOwnerCurrentSubscription?.durationDays || 30));
    setSubscriptionAction("extend");
  };

  const openChangeSubscription = () => {
    setChangeTemplateId(
      selectedOwnerCurrentSubscription?.templateId ||
        selectedOwnerCurrentSubscription?.planId ||
        ""
    );
    setSubscriptionPaymentMode("Unpaid");
    setPartialPaidAmount("");
    setSubscriptionPaymentMethod("Cash");
    setSubscriptionAction("change");
  };

  const openAddSubscription = () => {
    setChangeTemplateId("");
    setSubscriptionPaymentMode("Unpaid");
    setPartialPaidAmount("");
    setSubscriptionPaymentMethod("Cash");
    setSubscriptionAction("add");
  };

  const handleOwnerStatus = (ownerId, status) =>
    runAction(`owner-status:${ownerId}`, () => setOwnerStatus(ownerId, status));

  const handleSubscriptionAction = async (event) => {
    event.preventDefault();
    const subscription = selectedOwnerCurrentSubscription;
    if (subscriptionAction === "change" && !subscription) {
      addToast("This owner does not have a subscription to update", "error");
      return;
    }

    if (subscriptionAction === "extend") {
      const days = Number(extensionDays);
      if (!Number.isInteger(days) || days < 1) {
        addToast("Enter a valid extension period in days", "error");
        return;
      }
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const renewalDate = subscription.renewalDate
        ? new Date(`${subscription.renewalDate}T00:00:00`)
        : today;
      if (Number.isNaN(renewalDate.getTime())) {
        addToast("The current renewal date is invalid", "error");
        return;
      }
      const extensionStart = renewalDate > today ? renewalDate : today;
      extensionStart.setDate(extensionStart.getDate() + days);
      const saved = await runAction("subscription-action", () =>
        updateSubscription(subscription.id, {
          status: subscription.status === "Trial" ? "Trial" : "Active",
          renewalDate: extensionStart.toISOString().slice(0, 10),
        })
      );
      if (saved) setSubscriptionAction(null);
      return;
    }

    const template = activeSubscriptionTemplates.find(
      (item) => item.id === changeTemplateId
    );
    if (!template) {
      addToast("Select an active subscription plan", "error");
      return;
    }
    const isFreePlan =
      Number(template.amount) <= 0 || template.cycle === "Free Trial";
    const paymentMode = isFreePlan ? "Free" : subscriptionPaymentMode;
    if (
      !["Paid", "Unpaid", "Partially Paid", "Free"].includes(paymentMode)
    ) {
      addToast("Select a valid payment mode", "error");
      return;
    }
    if (
      paymentMode === "Partially Paid" &&
      (!Number(partialPaidAmount) ||
        Number(partialPaidAmount) <= 0 ||
        Number(partialPaidAmount) >= Number(template.amount))
    ) {
      addToast("Enter a partial payment between zero and the plan amount", "error");
      return;
    }
    if (subscriptionAction === "add") {
      const saved = await runAction("subscription-action", () =>
        createSubscription(selectedOwner.id, {
          templateId: template.id,
          paymentMode,
          partialPaidAmount: Number(partialPaidAmount) || undefined,
          method: subscriptionPaymentMethod,
        })
      );
      if (saved) setSubscriptionAction(null);
      return;
    }

    const startDate = new Date();
    const renewalDate = new Date(startDate);
    renewalDate.setDate(renewalDate.getDate() + Number(template.durationDays));
    const saved = await runAction("subscription-action", () =>
      updateSubscription(subscription.id, {
        templateId: template.id,
        planId: template.id,
        planName: template.name,
        cycle: template.cycle,
        durationDays: Number(template.durationDays),
        amount: paymentMode === "Free" ? 0 : Number(template.amount),
        paymentMode,
        status: template.cycle === "Free Trial" ? "Trial" : "Active",
        partialPaidAmount: Number(partialPaidAmount) || undefined,
        method: subscriptionPaymentMethod,
        startDate: startDate.toISOString().slice(0, 10),
        renewalDate: renewalDate.toISOString().slice(0, 10),
        autoRenew:
          template.cycle === "Free Trial" || paymentMode === "Free"
            ? false
            : subscription.autoRenew,
      })
    );
    if (saved) setSubscriptionAction(null);
  };

  const handleExport = () => {
    exportToCSV(
      "stayease-owners.csv",
      ["ID", "Name", "Email", "Phone", "Address", "PGs", "Plan", "Monthly Spend", "Status", "Joined"],
      filteredOwners.map((o) => [
        o.id,
        o.name,
        o.email,
        o.phone,
        o.address || o.city,
        o.pgCount,
        o.planName || "No plan assigned",
        o.monthlySpend,
        o.status,
        o.joinedAt,
      ])
    );
    addToast(`Exported ${filteredOwners.length} owner records`);
  };

  if (selectedOwner) {
    const paidTotal = selectedOwnerPayments
      .filter((payment) => payment.status === "Paid")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const daysRemaining = selectedOwnerCurrentSubscription?.renewalDate
      ? Math.max(
          0,
          Math.ceil(
            (new Date(`${selectedOwnerCurrentSubscription.renewalDate}T00:00:00`) -
              new Date(new Date().toDateString())) /
              86400000
          )
        )
      : null;

    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <button
          type="button"
          onClick={() => {
            if (fromSource === "subscriptions") {
              navigate("/subscriptions");
            } else {
              setSelectedOwnerId(null);
            }
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
        >
          <ArrowLeft size={16} />
          {fromSource === "subscriptions" ? "Back to subscriptions" : "Back to owners"}
        </button>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-700">
                {selectedOwner.name
                  .split(/\s+/)
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Owner profile · {selectedOwner.id}
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">
                  {selectedOwner.name}
                </h1>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge status={selectedOwner.status} />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedOwnerId(null);
                  openEditModal(selectedOwner);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Edit Profile
              </button>
              <button
                type="button"
                disabled={!selectedOwnerCurrentSubscription}
                onClick={openExtendSubscription}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CalendarPlus size={16} />
                Extend
              </button>
              <button
                type="button"
                disabled={Boolean(pendingAction)}
                onClick={() =>
                  handleOwnerStatus(
                    selectedOwner.id,
                    selectedOwner.status === "Active" ? "Suspended" : "Active"
                  )
                }
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
                  selectedOwner.status === "Active"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                } disabled:cursor-wait disabled:opacity-60`}
              >
                {pendingAction === `owner-status:${selectedOwner.id}` && <Loader2 size={15} className="mr-1.5 inline animate-spin" />}
                {pendingAction === `owner-status:${selectedOwner.id}` ? "Updating..." : selectedOwner.status === "Active"
                  ? "Suspend Owner"
                  : "Activate Owner"}
              </button>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Linked PGs", selectedOwnerPgs.length, Building2, "text-indigo-600"],
            [
              "Subscriptions",
              selectedOwnerSubscriptions.length,
              CreditCard,
              "text-violet-600",
            ],
            [
              "Transactions",
              selectedOwnerPayments.length,
              ReceiptText,
              "text-amber-600",
            ],
            ["Paid Total", formatINR(paidTotal), CreditCard, "text-emerald-600"],
          ].map(([label, value, Icon, color]) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <Icon size={16} className={color} />
              </div>
              <p className={`mt-2 text-xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <h2 className="text-base font-bold text-slate-900">
              Owner Information
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ["Email", selectedOwner.email, Mail],
                ["Phone", selectedOwner.phone || "Not provided", Phone],
                ["Address", selectedOwner.address || selectedOwner.city || "Not provided", MapPin],
                ["Joined", formatDate(selectedOwner.joinedAt), CalendarDays],
                ["GSTIN", selectedOwner.gstin || "Not provided", ReceiptText],
                ["PG count", selectedOwner.pgCount ?? selectedOwnerPgs.length, Building2],
              ].map(([label, value, Icon]) => (
                <div
                  key={label}
                  className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5"
                >
                  <Icon size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            {selectedOwner.notes && (
              <div className="mt-4 rounded-xl border border-slate-100 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Admin Notes
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">
                  {selectedOwner.notes}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900">
                  Current Plan
                </h2>
                <p className="mt-1 truncate text-sm font-semibold text-indigo-700">
                  {selectedOwnerCurrentSubscription?.planName ||
                    selectedOwner.planName ||
                    "No plan"}
                </p>
              </div>
              <button
                type="button"
                onClick={
                  selectedOwnerCurrentSubscription
                    ? openChangeSubscription
                    : openAddSubscription
                }
                disabled={!activeSubscriptionTemplates.length}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {selectedOwnerCurrentSubscription ? (
                  <ArrowRightLeft size={14} />
                ) : (
                  <CreditCard size={14} />
                )}
                {selectedOwnerCurrentSubscription ? "Change plan" : "Add plan"}
              </button>
            </div>
            {selectedOwnerCurrentSubscription ? (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-gradient-to-br from-indigo-50 to-slate-50 p-3 text-center text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-slate-400">Plan Price</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {formatINR(selectedOwnerCurrentSubscription.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Billing Cycle</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {selectedOwnerCurrentSubscription.cycle}
                      {selectedOwnerCurrentSubscription.durationDays
                        ? ` · ${selectedOwnerCurrentSubscription.durationDays} days`
                        : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Started</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {formatDate(selectedOwnerCurrentSubscription.startDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Renewal</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {formatDate(selectedOwnerCurrentSubscription.renewalDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Days Remaining</p>
                    <p className="mt-1 inline-flex items-center justify-center gap-1 font-bold text-slate-800">
                      <Clock3 size={13} className="text-indigo-500" />
                      {daysRemaining ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Subscription ID</p>
                    <p className="mt-1 truncate font-bold text-slate-800" title={selectedOwnerCurrentSubscription.id}>
                      {selectedOwnerCurrentSubscription.id}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedOwnerCurrentSubscription.status} />
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        selectedOwnerCurrentSubscription.autoRenew
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Auto-Renew:{" "}
                      {selectedOwnerCurrentSubscription.autoRenew ? "Enabled" : "Off"}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    Payment: {selectedOwnerCurrentSubscription.paymentMode || "Not recorded"}
                  </span>
                </div>
                {selectedOwnerSubscriptionTemplate?.features?.length > 0 && (
                  <ul className="space-y-2">
                    {selectedOwnerSubscriptionTemplate.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex gap-2 text-xs text-slate-600"
                      >
                        <span className="text-emerald-600">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : selectedOwnerPlan ? (
              <>
                <p className="mt-3 text-sm text-slate-500">
                  {selectedOwnerPlan.tagline || "Subscription plan"}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-center text-xs">
                  <div>
                    <p className="text-slate-400">Monthly</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {formatINR(selectedOwnerPlan.monthlyPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Yearly</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {formatINR(selectedOwnerPlan.yearlyPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Max PGs</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {selectedOwnerPlan.maxPgs}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Max Beds</p>
                    <p className="mt-1 font-bold text-slate-800">
                      {selectedOwnerPlan.maxBeds}
                    </p>
                  </div>
                </div>
                {selectedOwnerPlan.features?.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {selectedOwnerPlan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex gap-2 text-xs text-slate-600"
                      >
                        <span className="text-emerald-600">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  {selectedOwner.planName || "No plan assigned"}
                </p>
                {selectedOwner.planName ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Monthly spend: {formatINR(selectedOwner.monthlySpend)}
                  </p>
                ) : null}
              </div>
            )}
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Subscription History
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Plans and billing periods assigned to this owner
              </p>
            </div>
            <CreditCard size={18} className="text-slate-400" />
          </div>
          {selectedOwnerSubscriptions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
              No subscription history available.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Billing</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Start date</th>
                    <th className="px-4 py-3">Renewal date</th>
                    <th className="px-4 py-3">Auto-Renew</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedOwnerSubscriptions.map((subscription) => (
                    <tr key={subscription.id}>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {subscription.planName}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {subscription.cycle}
                        {subscription.durationDays
                          ? ` · ${subscription.durationDays} days`
                          : ""}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {formatINR(subscription.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatDate(subscription.startDate)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatDate(subscription.renewalDate)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            subscription.autoRenew
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {subscription.autoRenew ? "Enabled" : "Off"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={subscription.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Transaction History
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Payments and invoices associated with this owner
              </p>
            </div>
            <ReceiptText size={18} className="text-slate-400" />
          </div>
          {selectedOwnerPayments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
              No transactions found for this owner.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Type / PG</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">GST</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedOwnerPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {payment.invoiceNo || payment.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-slate-800">
                          {payment.type}
                        </p>
                        <p className="text-xs text-slate-500">{payment.pgName}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {payment.method || "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {formatINR(payment.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatINR(payment.gstAmount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {formatDate(payment.date)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInvoicePayment(payment)}
                          title="Print invoice"
                          aria-label={`Print invoice ${payment.invoiceNo || payment.id}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Printer size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <Modal
          open={Boolean(subscriptionAction)}
          onClose={() => setSubscriptionAction(null)}
          title={
            subscriptionAction === "extend"
              ? "Extend subscription"
              : subscriptionAction === "add"
                ? "Add subscription plan"
                : "Change subscription plan"
          }
          subtitle={
            subscriptionAction === "extend"
              ? "Add days to the current plan. Expired plans extend from today."
              : subscriptionAction === "add"
                ? "Choose an active template to assign a subscription to this owner."
                : "The current plan will be saved in subscription history and the new plan will start today."
          }
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSubscriptionAction} className="space-y-5">
            {subscriptionAction === "extend" ? (
              <div>
                <label htmlFor="subscription-extension-days" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Extend by (days) *
                </label>
                <input
                  id="subscription-extension-days"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={extensionDays}
                  onChange={(event) => setExtensionDays(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Current renewal date: {formatDate(selectedOwnerCurrentSubscription?.renewalDate)}
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="change-subscription-plan" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  New plan *
                </label>
                <ThemedDropdown
                  id="change-subscription-plan"
                  required
                  value={changeTemplateId}
                  onChange={(event) => {
                    const templateId = event.target.value;
                    const template = activeSubscriptionTemplates.find(
                      (item) => item.id === templateId
                    );
                    setChangeTemplateId(templateId);
                    setSubscriptionPaymentMode(
                      Number(template?.amount) > 0 &&
                        template?.cycle !== "Free Trial"
                        ? "Unpaid"
                        : "Free"
                    );
                    setPartialPaidAmount("");
                  }}
                  size="lg"
                  className="w-full"
                >
                  <option value="" disabled>Select an active plan</option>
                  {activeSubscriptionTemplates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name} · {template.cycle} · {formatINR(template.amount)}
                    </option>
                  ))}
                </ThemedDropdown>
                <p className="mt-2 text-xs text-slate-500">
                  Plan dates will restart from today using the selected plan duration.
                </p>
                {changeTemplateId &&
                  Number(
                    activeSubscriptionTemplates.find(
                      (item) => item.id === changeTemplateId
                    )?.amount
                  ) > 0 &&
                  activeSubscriptionTemplates.find(
                    (item) => item.id === changeTemplateId
                  )?.cycle !== "Free Trial" && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label htmlFor="subscription-payment-mode" className="mb-1.5 block text-sm font-semibold text-slate-700">
                          Payment mode *
                        </label>
                        <ThemedDropdown
                          id="subscription-payment-mode"
                          required
                          value={subscriptionPaymentMode}
                          onChange={(event) => {
                            setSubscriptionPaymentMode(event.target.value);
                            setPartialPaidAmount("");
                          }}
                          size="lg"
                          className="w-full"
                        >
                          <option value="Paid">Paid in full</option>
                          <option value="Unpaid">Unpaid</option>
                          <option value="Partially Paid">Partially paid</option>
                        </ThemedDropdown>
                      </div>
                      {subscriptionPaymentMode === "Partially Paid" && (
                        <div>
                          <label htmlFor="subscription-partial-payment" className="mb-1.5 block text-sm font-semibold text-slate-700">
                            Amount received *
                          </label>
                          <input
                            id="subscription-partial-payment"
                            type="number"
                            min="0.01"
                            step="0.01"
                            max={Number(
                              activeSubscriptionTemplates.find(
                                (item) => item.id === changeTemplateId
                              )?.amount
                            ) - 0.01}
                            required
                            value={partialPaidAmount}
                            onChange={(event) =>
                              setPartialPaidAmount(event.target.value)
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}
                      {subscriptionPaymentMode !== "Unpaid" && (
                        <div>
                          <label htmlFor="subscription-payment-method" className="mb-1.5 block text-sm font-semibold text-slate-700">
                            Payment method *
                          </label>
                          <ThemedDropdown
                            id="subscription-payment-method"
                            required
                            value={subscriptionPaymentMethod}
                            onChange={(event) =>
                              setSubscriptionPaymentMethod(event.target.value)
                            }
                            size="lg"
                            className="w-full"
                          >
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                          </ThemedDropdown>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSubscriptionAction(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={Boolean(pendingAction)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
              >
                {pendingAction === "subscription-action" && <Loader2 size={15} className="animate-spin" />}
                {pendingAction === "subscription-action"
                  ? "Saving..."
                  : subscriptionAction === "extend"
                  ? "Extend plan"
                  : subscriptionAction === "add"
                    ? "Add plan"
                    : "Update plan"}
              </button>
            </div>
          </form>
        </Modal>
        <InvoiceModal
          payment={invoicePayment}
          settings={settings}
          onClose={() => setInvoicePayment(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick summary pills */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["Total Owners", counts.total, "text-slate-900"],
          ["Active Owners", counts.active, "text-emerald-600"],
          ["Suspended", counts.suspended, "text-rose-600"],
        ].map(([label, val, color]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5"
          >
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${color}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Filters & Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <ThemedDropdown
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
          </ThemedDropdown>

          <ThemedDropdown
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            {locations.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Locations" : c}
              </option>
            ))}
          </ThemedDropdown>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Download size={16} />
            Export
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={16} />
            Add Owner
          </button>
        </div>
      </div>

      {/* Owners Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Owner</th>
                <th className="px-5 py-3.5">Address</th>
                <th className="px-5 py-3.5">PGs</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOwners.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No PG owners match your filters.
                  </td>
                </tr>
              ) : (
                filteredOwners.map((owner) => (
                  <tr key={owner.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedOwnerId(owner.id)}
                        className="text-left"
                      >
                        <p className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                          {owner.name}
                        </p>
                        <p className="text-xs text-slate-500">{owner.email}</p>
                      </button>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">
                      {owner.address || owner.city || "—"}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                      {owner.pgCount}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                      {owner.phone}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={owner.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOwnerId(owner.id)}
                          title="Inspect owner"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Eye size={16} />
                        </button>
                        {owner.status !== "Active" && (
                          <button
                            type="button"
                            disabled={Boolean(pendingAction)}
                            onClick={() => handleOwnerStatus(owner.id, "Active")}
                            title="Approve / Activate"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {pendingAction === `owner-status:${owner.id}` ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                          </button>
                        )}
                        {owner.status !== "Suspended" && (
                          <button
                            type="button"
                            disabled={Boolean(pendingAction)}
                            onClick={() => handleOwnerStatus(owner.id, "Suspended")}
                            title="Suspend owner"
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {pendingAction === `owner-status:${owner.id}` ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit PG Owner" : "Add New PG Owner"}
        subtitle={
          editingId
            ? "Update the owner’s contact and account details."
            : "Add the owner’s details and select a subscription plan."
        }
        maxWidth="max-w-5xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <UserRound size={19} />
              </span>
              <div>
                <h2 className="font-bold text-slate-900">Owner details</h2>
                <p className="text-xs text-slate-500">
                  {editingId
                    ? "Update primary contact and account status."
                    : "Only the three contact fields are required."}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="owner-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  id="owner-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Arjun Mehta"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label htmlFor="owner-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address *
                </label>
                <input
                  id="owner-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="owner@pgstay.in"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label htmlFor="owner-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Phone Number *
                </label>
                <input
                  id="owner-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              {!editingId ? (
                <div>
                  <label htmlFor="owner-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Password <span className="font-normal text-slate-400">Optional</span>
                  </label>
                  <input
                    id="owner-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Leave blank to use phone number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Defaults to the phone number if left blank.
                  </p>
                </div>
              ) : (
                <div>
                  <label htmlFor="owner-status" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Account Status
                  </label>
                  <ThemedDropdown
                    id="owner-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    size="lg"
                    buttonClassName="bg-white px-3.5"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </ThemedDropdown>
                </div>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="owner-address" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Address <span className="font-normal text-slate-400">Optional</span>
                </label>
                <textarea
                  id="owner-address"
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, locality, city, state"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </section>

          {!editingId && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-slate-900">Subscription plan *</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Select the initial plan for this owner.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">
                  REQUIRED
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeSubscriptionTemplates.map((template) => (
                  <label
                    key={template.id}
                    className={`block cursor-pointer rounded-xl border p-3.5 transition ${
                      form.subscriptionTemplateId === template.id
                        ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-200"
                        : "border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="owner-subscription-template"
                      value={template.id}
                      required
                      checked={form.subscriptionTemplateId === template.id}
                      onChange={() =>
                        setForm({
                          ...form,
                          subscriptionTemplateId: template.id,
                          paymentMode: Number(template.amount) > 0 ? "Paid" : "Free",
                          partialPaidAmount: "",
                        })
                      }
                      className="sr-only"
                    />
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block text-sm font-semibold text-slate-900">{template.name}</span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {template.cycle} · {template.durationDays} days
                        </span>
                      </span>
                      <span className="text-sm font-bold text-indigo-700">{formatINR(template.amount)}</span>
                    </span>
                  </label>
                ))}
              </div>
              {activeSubscriptionTemplates.length === 0 && (
                <div className="mt-3 rounded-xl border border-dashed border-slate-300 p-3.5 text-xs text-slate-500">
                  <span>An active plan is required to create an owner. </span>
                  <Link to="/subscriptions" className="font-semibold text-indigo-600 hover:text-indigo-700">
                    Create a subscription template
                  </Link>
                </div>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <CreditCard size={19} />
                </span>
                <div>
                  <h2 className="font-bold text-slate-900">
                    {editingId ? "Billing & internal notes" : "Payment method & billing"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {!editingId && selectedTemplate
                      ? `Plan total: ${formatINR(selectedTemplate.amount)} · Choose payment mode and optional billing details.`
                      : !editingId
                        ? "Optional GSTIN and onboarding notes. Select a plan above to record payment."
                        : "Optional GSTIN and private onboarding notes."}
                  </p>
                </div>
              </div>
            </div>

            {!editingId && selectedTemplate && (
              <div className="mb-5 space-y-4 border-b border-slate-100 pb-5">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    ["Paid", "Paid in full"],
                    ["Unpaid", "Collect later"],
                    ["Partially Paid", "Split payment"],
                    ["Free", "Complimentary"],
                  ].map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={Number(selectedTemplate.amount) <= 0 && mode !== "Free"}
                      onClick={() => setForm({ ...form, paymentMode: mode })}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        form.paymentMode === mode
                          ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-200"
                          : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <span className="block text-xs font-bold">{mode}</span>
                      <span className="mt-0.5 block text-[11px]">{label}</span>
                    </button>
                  ))}
                </div>

                {form.paymentMode === "Partially Paid" && (
                  <div className="max-w-xs">
                    <label htmlFor="partial-payment" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Amount paid now *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">₹</span>
                      <input
                        id="partial-payment"
                        type="number"
                        min="0.01"
                        max={Number(selectedTemplate.amount) - 0.01}
                        step="0.01"
                        required
                        value={form.partialPaidAmount}
                        onChange={(e) => setForm({ ...form, partialPaidAmount: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-7 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Remaining {formatINR(Math.max(0, Number(selectedTemplate.amount) - (Number(form.partialPaidAmount) || 0)))} will be added as pending.
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
                  {form.paymentMode === "Free"
                    ? "The subscription will be complimentary with a ₹0 plan amount and no payment transaction."
                      : form.paymentMode === "Partially Paid"
                        ? "The amount paid now and the remaining pending balance will both appear in transaction history."
                        : "The full plan amount will be recorded as paid in transaction history."}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="owner-gstin" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  GSTIN <span className="font-normal text-slate-400">Optional</span>
                </label>
                <input
                  id="owner-gstin"
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  placeholder="29ABCDE1234F1Z5"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label
                  htmlFor="owner-notes"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Internal Notes{" "}
                  <span className="font-normal text-slate-400">Optional</span>
                </label>
                <input
                  id="owner-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Add private onboarding notes..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(pendingAction) || (!editingId && (!form.subscriptionTemplateId || !activeSubscriptionTemplates.length))}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pendingAction === "save-owner" && <Loader2 size={15} className="animate-spin" />}
              {pendingAction === "save-owner" ? "Saving..." : editingId ? "Save Changes" : "Create Owner"}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

export default Owners;
