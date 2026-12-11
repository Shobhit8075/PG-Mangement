import { useMemo, useState } from "react";
import { Search, Plus, Shield, UserCheck, UserX } from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";

const ROLE_PERMISSIONS = [
  {
    role: "Super Admin",
    access: "Full platform, billing, staff, and system settings control",
  },
  {
    role: "Verification Officer",
    access: "Approve/reject PG owner KYC and inspect PG buildings",
  },
  {
    role: "Finance Manager",
    access: "Manage subscriptions, invoices, refunds, and GST reports",
  },
  {
    role: "Support Lead",
    access: "View owner/PG profiles and handle onboarding tickets",
  },
];

const Staff = () => {
  const { staff, addStaffMember, updateStaffMember, addToast } = useAdmin();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Verification Officer",
    department: "Trust & Safety",
  });

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      const matchesQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q);
      const matchesRole = roleFilter === "All" || m.role === roleFilter;
      return matchesQ && matchesRole;
    });
  }, [staff, search, roleFilter]);

  const handleInvite = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      addToast("Name and email are required", "error");
      return;
    }
    addStaffMember(form);
    setForm({
      name: "",
      email: "",
      phone: "",
      role: "Verification Officer",
      department: "Trust & Safety",
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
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
              placeholder="Search team member..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Roles</option>
            {ROLE_PERMISSIONS.map((r) => (
              <option key={r.role} value={r.role}>
                {r.role}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={16} /> Invite Staff
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Staff Directory */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Role & Dept</th>
                  <th className="px-5 py-3.5">Last Active</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-900">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-slate-800">
                        {member.role}
                      </p>
                      <p className="text-xs text-slate-500">
                        {member.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {member.lastActive}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={member.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateStaffMember(member.id, {
                            status:
                              member.status === "Active"
                                ? "Inactive"
                                : "Active",
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          member.status === "Active"
                            ? "text-rose-600 hover:bg-rose-50"
                            : "text-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        {member.status === "Active" ? (
                          <>
                            <UserX size={14} /> Disable
                          </>
                        ) : (
                          <>
                            <UserCheck size={14} /> Enable
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Role Permissions Guide */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Shield size={18} className="text-indigo-600" />
            <h3 className="font-bold text-slate-900">Role Permissions</h3>
          </div>
          <div className="space-y-3">
            {ROLE_PERMISSIONS.map((item) => (
              <div
                key={item.role}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {item.role}
                </p>
                <p className="mt-1 text-xs text-slate-500">{item.access}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Invite Staff Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Invite Platform Staff"
        subtitle="Grant role-based access to the StayEase Super Admin panel"
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Kabir Malhotra"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="kabir@stayease.in"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {ROLE_PERMISSIONS.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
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
              Send Invite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Staff;
