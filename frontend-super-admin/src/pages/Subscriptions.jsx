import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  ArrowLeft,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Trash2,
  Loader2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import ThemedDropdown from "../components/ThemedDropdown";
import { formatDate, formatINR } from "../utils/formatters";

const PLAN_DURATIONS = {
  Yearly: 365,
  Monthly: 30,
  Weekly: 7,
  "Free Trial": 3,
  "Custom Day": 7,
};

const getRenewalDate = (renewalDate) =>
  new Date(renewalDate || Date.now());

const Subscriptions = () => {
  const navigate = useNavigate();
  const {
    owners,
    subscriptions,
    subscriptionTemplates,
    plans,
    createSubscriptionTemplate,
    toggleSubscriptionTemplateActive,
    updateSubscription,
    deleteSubscription,
    addToast,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");
  const [pageMode, setPageMode] = useState(null);
  const [subscriptionToDelete, setSubscriptionToDelete] = useState(null);
  const [templateForm, setTemplateForm] = useState({
    name: "",
    cycle: "Monthly",
    durationDays: PLAN_DURATIONS.Monthly,
    amount: "0",
  });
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

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((s) => {
      const matchesQ =
        !q ||
        s.ownerName.toLowerCase().includes(q) ||
        s.ownerEmail.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || s.status === statusFilter;
      const matchesPlan =
        planFilter === "All" ||
        (s.templateId || s.planId) === planFilter ||
        s.planId === planFilter;
      return matchesQ && matchesStatus && matchesPlan;
    });
  }, [subscriptions, search, statusFilter, planFilter]);

  const summary = useMemo(
    () => ({
      active: subscriptions.filter((s) => s.status === "Active").length,
      trial: subscriptions.filter((s) => s.status === "Trial").length,
      pending: subscriptions.filter((s) => s.status === "Pending").length,
      expired: subscriptions.filter(
        (s) => s.status === "Expired" || s.status === "Cancelled"
      ).length,
    }),
    [subscriptions]
  );

  const handleRenew = (sub) => {
    const nextDate = getRenewalDate(sub.renewalDate);
    const durationDays =
      sub.durationDays || PLAN_DURATIONS[sub.cycle] || PLAN_DURATIONS.Monthly;
    nextDate.setDate(nextDate.getDate() + durationDays);
    return runAction(`renew:${sub.id}`, () =>
      updateSubscription(sub.id, {
        status: "Active",
        renewalDate: nextDate.toISOString().slice(0, 10),
      })
    );
  };

  const openTemplatePage = () => {
    setTemplateForm({
      name: "",
      cycle: "Monthly",
      durationDays: PLAN_DURATIONS.Monthly,
      amount: "0",
    });
    setPageMode("template");
  };

  const handlePlanTypeChange = (cycle) => {
    setTemplateForm((current) => ({
      ...current,
      cycle,
      durationDays: PLAN_DURATIONS[cycle],
      amount: cycle === "Free Trial" ? "0" : current.amount,
    }));
  };

  const handleTemplateSubmit = async (e) => {
    e.preventDefault();
    const created = await runAction("create-template", () =>
      createSubscriptionTemplate({
        ...templateForm,
        name: templateForm.name.trim(),
        durationDays: Number(templateForm.durationDays),
        amount: templateForm.cycle === "Free Trial" ? 0 : Number(templateForm.amount),
      })
    );
    if (created) setPageMode(null);
  };

  const handleDeleteSubscription = async () => {
    if (!subscriptionToDelete) return;
    const deleted = await runAction("delete-subscription", () =>
      deleteSubscription(subscriptionToDelete.id)
    );
    if (deleted) setSubscriptionToDelete(null);
  };

  const handleTemplateToggle = (templateId) =>
    runAction(`template:${templateId}`, () =>
      toggleSubscriptionTemplateActive(templateId)
    );

  const handleAutoRenewToggle = (sub) =>
    runAction(`auto-renew:${sub.id}`, () =>
      updateSubscription(sub.id, { autoRenew: !sub.autoRenew })
    );

  const handleSubscriptionStatus = (sub, status) =>
    runAction(`status:${sub.id}`, () =>
      updateSubscription(sub.id, { status })
    );

  const openOwnerProfile = (sub) => {
    const matchedOwner = owners.find(
      (o) =>
        o.id === sub.ownerId ||
        (sub.ownerEmail && o.email?.toLowerCase() === sub.ownerEmail.toLowerCase())
    );
    if (!matchedOwner) {
      addToast("Owner profile not found", "error");
      return;
    }
    navigate(`/owners?ownerId=${encodeURIComponent(matchedOwner.id)}&from=subscriptions`);
  };

  if (pageMode === "template") {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <button
          type="button"
          onClick={() => setPageMode(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
        >
          <ArrowLeft size={16} />
          Back to subscriptions
        </button>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              Create Subscription Template
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Save a reusable plan. Select it when creating an owner.
            </p>
          </div>
          <form onSubmit={handleTemplateSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="template-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Plan Name *
                </label>
                <input
                  id="template-name"
                  required
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  placeholder="e.g. Growth Monthly"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="template-cycle" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Plan Type *
                </label>
                <ThemedDropdown
                  id="template-cycle"
                  value={templateForm.cycle}
                  onChange={(e) => handlePlanTypeChange(e.target.value)}
                  size="lg"
                  buttonClassName="bg-white"
                >
                  {Object.keys(PLAN_DURATIONS).map((cycle) => (
                    <option key={cycle} value={cycle}>{cycle}</option>
                  ))}
                </ThemedDropdown>
              </div>
              <div>
                <label htmlFor="template-duration" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Duration (days) *
                </label>
                <input
                  id="template-duration"
                  type="number"
                  min={1}
                  required
                  readOnly={
                    templateForm.cycle !== "Custom Day" &&
                    templateForm.cycle !== "Free Trial"
                  }
                  value={templateForm.durationDays}
                  onChange={(e) => setTemplateForm({ ...templateForm, durationDays: e.target.value })}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 ${
                    templateForm.cycle !== "Custom Day" &&
                    templateForm.cycle !== "Free Trial"
                      ? "cursor-not-allowed bg-slate-50 text-slate-500"
                      : "bg-white"
                  }`}
                />
              </div>
              <div>
                <label htmlFor="template-amount" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Amount (₹) *
                </label>
                <input
                  id="template-amount"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  readOnly={templateForm.cycle === "Free Trial"}
                  value={templateForm.amount}
                  onChange={(e) => setTemplateForm({ ...templateForm, amount: e.target.value })}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 ${
                    templateForm.cycle === "Free Trial" ? "cursor-not-allowed bg-slate-50 text-slate-500" : "bg-white"
                  }`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button type="button" onClick={() => setPageMode(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={Boolean(pendingAction)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
                {pendingAction === "create-template" && <Loader2 size={15} className="animate-spin" />}
                {pendingAction === "create-template" ? "Saving..." : "Save Template"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Active Plans", summary.active, "text-emerald-600"],
          ["In Free Trial", summary.trial, "text-indigo-600"],
          ["Pending Payment", summary.pending, "text-amber-600"],
          ["Expired / Cancelled", summary.expired, "text-slate-600"],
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

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Saved Subscription Templates</h2>
            <p className="mt-1 text-xs text-slate-500">
              These templates can be selected while creating an owner.
            </p>
          </div>
          <button
            type="button"
            onClick={openTemplatePage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            <Plus size={16} />
            Create Template
          </button>
        </div>
        {subscriptionTemplates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
            <p className="text-sm font-medium text-slate-700">No templates created yet</p>
            <p className="mt-1 text-xs text-slate-500">Create a reusable plan here; it will then be available on the Add Owner page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {subscriptionTemplates.map((template) => (
              <article key={template.id} className={`rounded-xl border p-4 ${template.active ? "border-slate-200" : "border-slate-100 bg-slate-50 opacity-70"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{template.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{template.cycle} · {template.durationDays} days</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${template.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                    {template.active ? "Active" : "Archived"}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-lg font-bold text-indigo-700">{formatINR(template.amount)}</span>
                  <button
                    type="button"
                    onClick={() => handleTemplateToggle(template.id)}
                    disabled={Boolean(pendingAction)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-700 disabled:cursor-wait disabled:opacity-60"
                  >
                    {pendingAction === `template:${template.id}` && <Loader2 size={13} className="animate-spin" />}
                    {pendingAction === `template:${template.id}` ? "Saving..." : template.active ? "Archive" : "Activate"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search owner or subscription ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <ThemedDropdown
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            <option value="All">All Plans</option>
            {subscriptionTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </ThemedDropdown>

          <ThemedDropdown
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Trial">Trial</option>
            <option value="Pending">Pending</option>
            <option value="Expired">Expired</option>
            <option value="Cancelled">Cancelled</option>
          </ThemedDropdown>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Subscription</th>
                <th className="px-5 py-3.5">Owner</th>
                <th className="px-5 py-3.5">Plan & Billing</th>
                <th className="px-5 py-3.5">Renewal Date</th>
                <th className="px-5 py-3.5">Auto-Renew</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubs.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No subscriptions match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 text-xs font-bold text-slate-700">
                      {sub.id}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => openOwnerProfile(sub)}
                        className="text-left"
                      >
                        <p className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                          {sub.ownerName}
                        </p>
                        <p className="text-xs text-slate-500">{sub.ownerEmail}</p>
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-800">
                        {sub.planName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatINR(sub.amount)} / {sub.cycle} ·{" "}
                        {sub.durationDays || PLAN_DURATIONS[sub.cycle] || "—"}{" "}
                        days
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">
                      {formatDate(sub.renewalDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleAutoRenewToggle(sub)}
                        disabled={Boolean(pendingAction)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sub.autoRenew
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-500"
                        } disabled:cursor-wait disabled:opacity-60`}
                      >
                        {pendingAction === `auto-renew:${sub.id}` && <Loader2 size={12} className="mr-1 inline animate-spin" />}
                        {pendingAction === `auto-renew:${sub.id}` ? "Saving..." : sub.autoRenew ? "Enabled" : "Off"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={sub.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRenew(sub)}
                          disabled={Boolean(pendingAction)}
                          title="Renew plan"
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
                        >
                          {pendingAction === `renew:${sub.id}` ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                        </button>
                        {sub.status !== "Active" ? (
                          <button
                            type="button"
                            onClick={() => handleSubscriptionStatus(sub, "Active")}
                            disabled={Boolean(pendingAction)}
                            title="Activate"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {pendingAction === `status:${sub.id}` ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSubscriptionStatus(sub, "Cancelled")}
                            disabled={Boolean(pendingAction)}
                            title="Cancel subscription"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {pendingAction === `status:${sub.id}` ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                          </button>
                        )}
                        {sub.status === "Pending" && (
                          <button
                            type="button"
                            onClick={() => setSubscriptionToDelete(sub)}
                            title="Delete pending subscription"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={16} />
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

      <Modal
        open={Boolean(subscriptionToDelete)}
        onClose={() => setSubscriptionToDelete(null)}
        title="Delete pending subscription?"
        subtitle="This action permanently removes the pending record."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Delete subscription{" "}
            <span className="font-semibold text-slate-900">
              {subscriptionToDelete?.id}
            </span>
            ? Active, trial, expired, and cancelled subscriptions cannot be
            deleted.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSubscriptionToDelete(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Keep Subscription
            </button>
            <button
              type="button"
              onClick={handleDeleteSubscription}
              disabled={Boolean(pendingAction)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
            >
              {pendingAction === "delete-subscription" && <Loader2 size={15} className="animate-spin" />}
              {pendingAction === "delete-subscription" ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Subscriptions;
