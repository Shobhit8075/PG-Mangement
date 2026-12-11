import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Eye,
  CheckCircle,
  Ban,
  Trash2,
  MapPin,
  Phone,
  Mail,
  Building2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import SlideOver from "../components/SlideOver";
import { exportToCSV, formatDate, formatINR } from "../utils/formatters";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  city: "",
  planId: "PLAN-STARTER",
  status: "Active",
  gstin: "",
  notes: "",
};

const Owners = () => {
  const {
    owners,
    pgs,
    plans,
    addOwner,
    updateOwner,
    setOwnerStatus,
    deleteOwner,
    addToast,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedOwnerId, setSelectedOwnerId] = useState(null);

  const cities = useMemo(
    () => ["All", ...Array.from(new Set(owners.map((o) => o.city))).sort()],
    [owners]
  );

  const filteredOwners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return owners.filter((o) => {
      const matchesQuery =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const matchesCity = cityFilter === "All" || o.city === cityFilter;
      return matchesQuery && matchesStatus && matchesCity;
    });
  }, [owners, search, statusFilter, cityFilter]);

  const counts = useMemo(
    () => ({
      total: owners.length,
      active: owners.filter((o) => o.status === "Active").length,
      pending: owners.filter((o) => o.status === "Pending").length,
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

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, planId: plans[0]?.id || "PLAN-STARTER" });
    setModalOpen(true);
  };

  const openEditModal = (owner) => {
    setEditingId(owner.id);
    setForm({
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      city: owner.city,
      planId: owner.planId,
      status: owner.status,
      gstin: owner.gstin || "",
      notes: owner.notes || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.city.trim()) {
      addToast("Name, email, and city are required", "error");
      return;
    }
    if (editingId) {
      updateOwner(editingId, form);
    } else {
      addOwner(form);
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    exportToCSV(
      "stayease-owners.csv",
      ["ID", "Name", "Email", "Phone", "City", "PGs", "Plan", "Monthly Spend", "KYC", "Status", "Joined"],
      filteredOwners.map((o) => [
        o.id,
        o.name,
        o.email,
        o.phone,
        o.city,
        o.pgCount,
        o.planName,
        o.monthlySpend,
        o.kycStatus,
        o.status,
        o.joinedAt,
      ])
    );
    addToast(`Exported ${filteredOwners.length} owner records`);
  };

  return (
    <div className="space-y-6">
      {/* Quick summary pills */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Total Owners", counts.total, "text-slate-900"],
          ["Active & Verified", counts.active, "text-emerald-600"],
          ["Pending KYC", counts.pending, "text-amber-600"],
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

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Cities" : c}
              </option>
            ))}
          </select>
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
          <table className="w-full min-w-[780px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Owner</th>
                <th className="px-5 py-3.5">City</th>
                <th className="px-5 py-3.5">PGs</th>
                <th className="px-5 py-3.5">Plan & Spend</th>
                <th className="px-5 py-3.5">KYC</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOwners.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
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
                      {owner.city}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                      {owner.pgCount}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {owner.planName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatINR(owner.monthlySpend)}/mo
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={owner.kycStatus} />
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
                            onClick={() => setOwnerStatus(owner.id, "Active")}
                            title="Approve / Activate"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {owner.status !== "Suspended" && (
                          <button
                            type="button"
                            onClick={() => setOwnerStatus(owner.id, "Suspended")}
                            title="Suspend owner"
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteOwner(owner.id)}
                          title="Delete owner"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={16} />
                        </button>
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
        subtitle="Onboard a PG operator and assign their initial SaaS plan"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Arjun Mehta"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="owner@pgstay.in"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Primary City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Bengaluru"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Subscription Plan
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
                Account Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              placeholder="29ABCDE1234F1Z5"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Internal Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="KYC comments or onboarding notes..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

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
              {editingId ? "Save Changes" : "Create Owner"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Owner Details Drawer */}
      <SlideOver
        open={Boolean(selectedOwner)}
        onClose={() => setSelectedOwnerId(null)}
        title={selectedOwner?.name || ""}
        subtitle={`Owner ID: ${selectedOwner?.id || ""} · Joined ${formatDate(
          selectedOwner?.joinedAt
        )}`}
      >
        {selectedOwner && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedOwner.status} />
              <StatusBadge status={selectedOwner.kycStatus} />
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {selectedOwner.planName}
              </span>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail size={15} className="text-slate-400" />
                <span>{selectedOwner.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone size={15} className="text-slate-400" />
                <span>{selectedOwner.phone || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <MapPin size={15} className="text-slate-400" />
                <span>{selectedOwner.city}</span>
              </div>
              {selectedOwner.gstin && (
                <div className="pt-1 text-xs text-slate-500">
                  GSTIN: <span className="font-semibold text-slate-700">{selectedOwner.gstin}</span>
                </div>
              )}
            </div>

            {selectedOwner.notes && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Admin Notes
                </h4>
                <p className="mt-1.5 text-sm text-slate-600">{selectedOwner.notes}</p>
              </div>
            )}

            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <Building2 size={14} /> Linked PG Buildings ({selectedOwnerPgs.length})
              </h4>
              {selectedOwnerPgs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                  No PG buildings registered under this owner yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedOwnerPgs.map((pg) => (
                    <div
                      key={pg.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {pg.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {pg.occupiedBeds}/{pg.totalBeds} beds · {pg.type}
                        </p>
                      </div>
                      <StatusBadge status={pg.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedOwnerId(null);
                  openEditModal(selectedOwner);
                }}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Profile
              </button>
              {selectedOwner.status !== "Active" ? (
                <button
                  type="button"
                  onClick={() => setOwnerStatus(selectedOwner.id, "Active")}
                  className="flex-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Approve & Activate
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOwnerStatus(selectedOwner.id, "Suspended")}
                  className="flex-1 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  Suspend Owner
                </button>
              )}
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
};

export default Owners;
