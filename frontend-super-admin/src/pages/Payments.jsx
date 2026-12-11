import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Receipt,
  Printer,
  CheckCircle,
  RotateCcw,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import { exportToCSV, formatDate, formatINR } from "../utils/formatters";

const Payments = () => {
  const {
    payments,
    owners,
    settings,
    recordPayment,
    updatePaymentStatus,
    addToast,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [recordOpen, setRecordOpen] = useState(false);
  const [invoicePayment, setInvoicePayment] = useState(null);

  const [form, setForm] = useState({
    ownerId: owners[0]?.id || "",
    pgName: "",
    type: "Subscription",
    method: "Razorpay UPI",
    amount: 4999,
    status: "Paid",
  });

  const summary = useMemo(() => {
    const paid = payments
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + p.amount, 0);
    const pending = payments
      .filter((p) => p.status === "Pending")
      .reduce((sum, p) => sum + p.amount, 0);
    const refunded = payments
      .filter((p) => p.status === "Refunded")
      .reduce((sum, p) => sum + p.amount, 0);
    const gstCollected = payments
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + (p.gstAmount || 0), 0);
    return { paid, pending, refunded, gstCollected };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesQ =
        !q ||
        p.invoiceNo.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.pgName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      const matchesType = typeFilter === "All" || p.type === typeFilter;
      return matchesQ && matchesStatus && matchesType;
    });
  }, [payments, search, statusFilter, typeFilter]);

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    recordPayment(form);
    setRecordOpen(false);
  };

  const handleExport = () => {
    exportToCSV(
      "stayease-payments.csv",
      ["Invoice", "Owner", "PG", "Type", "Method", "Amount", "GST", "Status", "Date"],
      filteredPayments.map((p) => [
        p.invoiceNo,
        p.ownerName,
        p.pgName,
        p.type,
        p.method,
        p.amount,
        p.gstAmount,
        p.status,
        p.date,
      ])
    );
    addToast(`Exported ${filteredPayments.length} payment records`);
  };

  return (
    <div className="space-y-6">
      {/* Financial Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Total Collected", formatINR(summary.paid), "text-emerald-600"],
          ["Pending Settlement", formatINR(summary.pending), "text-amber-600"],
          ["Total GST Collected", formatINR(summary.gstCollected), "text-indigo-600"],
          ["Refunds Processed", formatINR(summary.refunded), "text-slate-600"],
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
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, owner, PG..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Types</option>
            <option value="Subscription">Subscription</option>
            <option value="Platform Commission">Platform Commission</option>
            <option value="Setup Fee">Setup Fee</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download size={16} /> Export
          </button>
          <button
            type="button"
            onClick={() => setRecordOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={16} /> Record Payment
          </button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Invoice</th>
                <th className="px-5 py-3.5">Owner & PG</th>
                <th className="px-5 py-3.5">Type & Method</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No transactions match your filters.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-bold text-slate-900">
                        {pay.invoiceNo}
                      </p>
                      <p className="text-[11px] text-slate-400">{pay.id}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-800">
                        {pay.ownerName}
                      </p>
                      <p className="text-xs text-slate-500">{pay.pgName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-slate-700">
                        {pay.type}
                      </p>
                      <p className="text-xs text-slate-500">{pay.method}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-bold text-slate-900">
                        {formatINR(pay.amount)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        incl. GST {formatINR(pay.gstAmount)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">
                      {formatDate(pay.date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={pay.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInvoicePayment(pay)}
                          title="View Invoice"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Receipt size={16} />
                        </button>
                        {pay.status === "Pending" && (
                          <button
                            type="button"
                            onClick={() => updatePaymentStatus(pay.id, "Paid")}
                            title="Mark Paid"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {pay.status === "Paid" && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePaymentStatus(pay.id, "Refunded")
                            }
                            title="Issue Refund"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                          >
                            <RotateCcw size={15} />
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

      {/* Record Manual Payment Modal */}
      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record Manual Payment"
        subtitle={`GST (${settings.gstRate}%) is calculated automatically`}
      >
        <form onSubmit={handleRecordSubmit} className="space-y-4">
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

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              PG Building / Reference
            </label>
            <input
              type="text"
              value={form.pgName}
              onChange={(e) => setForm({ ...form, pgName: e.target.value })}
              placeholder="e.g. Green Valley PG — Koramangala"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Payment Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Subscription">Subscription</option>
                <option value="Platform Commission">Platform Commission</option>
                <option value="Setup Fee">Setup Fee</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Method
              </label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Razorpay UPI">Razorpay UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Amount (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRecordOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Record Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Invoice Receipt Modal */}
      <Modal
        open={Boolean(invoicePayment)}
        onClose={() => setInvoicePayment(null)}
        title="Tax Invoice Preview"
        subtitle={invoicePayment?.invoiceNo}
      >
        {invoicePayment && (
          <div className="space-y-5 text-sm">
            <div className="flex items-start justify-between rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-base font-bold text-indigo-600">
                  {settings.platformName} Technologies Pvt. Ltd.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {settings.companyAddress}
                </p>
                <p className="text-xs text-slate-500">{settings.supportEmail}</p>
              </div>
              <StatusBadge status={invoicePayment.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Billed To</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {invoicePayment.ownerName}
                </p>
                <p className="text-slate-600">{invoicePayment.pgName}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400">Invoice Date</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(invoicePayment.date)}
                </p>
                <p className="text-slate-600">{invoicePayment.method}</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              <div className="flex justify-between px-4 py-3">
                <span className="text-slate-600">
                  {invoicePayment.type} Charges
                </span>
                <span className="font-semibold text-slate-900">
                  {formatINR(invoicePayment.amount - (invoicePayment.gstAmount || 0))}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-slate-600">
                  GST ({settings.gstRate}%)
                </span>
                <span className="font-semibold text-slate-900">
                  {formatINR(invoicePayment.gstAmount || 0)}
                </span>
              </div>
              <div className="flex justify-between bg-slate-50 px-4 py-3 font-bold text-slate-900">
                <span>Total Invoice Amount</span>
                <span>{formatINR(invoicePayment.amount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Printer size={15} /> Print Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Payments;
