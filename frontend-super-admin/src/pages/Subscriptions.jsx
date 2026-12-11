import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import { formatDate, formatINR } from "../utils/formatters";

const Subscriptions = () => {
  const {
    subscriptions,
    owners,
    plans,
    assignSubscription,
    updateSubscription,
    deleteSubscription,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [subscriptionToDelete, setSubscriptionToDelete] = useState(null);

  const [form, setForm] = useState({
    ownerId: owners[0]?.id || "",
    planId: plans[1]?.id || plans[0]?.id || "",
    cycle: "Monthly",
    status: "Active",
    autoRenew: true,
  });

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((s) => {
      const matchesQ =
        !q ||
        s.ownerName.toLowerCase().includes(q) ||
        s.ownerEmail.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || s.status === statusFilter;
      const matchesPlan = planFilter === "All" || s.planId === planFilter;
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
    const nextDate = new Date(sub.renewalDate || Date.now());
    nextDate.setMonth(nextDate.getMonth() + (sub.cycle === "Yearly" ? 12 : 1));
    updateSubscription(sub.id, {
      status: "Active",
      renewalDate: nextDate.toISOString().slice(0, 10),
    });
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    assignSubscription(form);
    setModalOpen(false);
  };

  const handleDeleteSubscription = async () => {
    if (!subscriptionToDelete) return;
    const deleted = await deleteSubscription(subscriptionToDelete.id);
    if (deleted) setSubscriptionToDelete(null);
  };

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

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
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

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Trial">Trial</option>
            <option value="Pending">Pending</option>
            <option value="Expired">Expired</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Plus size={16} />
          Assign Subscription
        </button>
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
                      <p className="text-sm font-semibold text-slate-900">
                        {sub.ownerName}
                      </p>
                      <p className="text-xs text-slate-500">{sub.ownerEmail}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-800">
                        {sub.planName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatINR(sub.amount)} / {sub.cycle}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">
                      {formatDate(sub.renewalDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateSubscription(sub.id, {
                            autoRenew: !sub.autoRenew,
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sub.autoRenew
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {sub.autoRenew ? "Enabled" : "Off"}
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
                          title="Renew plan"
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                        >
                          <RefreshCw size={15} />
                        </button>
                        {sub.status !== "Active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateSubscription(sub.id, { status: "Active" })
                            }
                            title="Activate"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateSubscription(sub.id, { status: "Cancelled" })
                            }
                            title="Cancel subscription"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle size={16} />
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

      {/* Assign Subscription Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assign Owner Subscription"
        subtitle="Create or upgrade a PG owner's subscription plan"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              PG Owner
            </label>
            <select
              value={form.ownerId}
              onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.city})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Select Plan
              </label>
              <select
                value={form.planId}
                onChange={(e) => setForm({ ...form, planId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatINR(p.monthlyPrice)}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Billing Cycle
              </label>
              <select
                value={form.cycle}
                onChange={(e) => setForm({ ...form, cycle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.autoRenew}
              onChange={(e) =>
                setForm({ ...form, autoRenew: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Enable automatic renewal
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Assign Plan
            </button>
          </div>
        </form>
      </Modal>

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
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Subscriptions;
