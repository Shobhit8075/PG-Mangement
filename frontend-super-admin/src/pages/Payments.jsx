
import { useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  Receipt,
  CheckCircle,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import InvoiceModal from "../components/InvoiceModal";
import ThemedDropdown from "../components/ThemedDropdown";
import { exportToCSV, formatDate, formatINR } from "../utils/formatters";

const Payments = () => {
  const {
    payments,
    settings,
    updatePaymentStatus,
    addToast,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [invoicePayment, setInvoicePayment] = useState(null);
  const [updatingPaymentId, setUpdatingPaymentId] = useState("");
  const paymentUpdateInProgress = useRef(false);

  const handlePaymentStatusUpdate = async (paymentId, status) => {
    if (paymentUpdateInProgress.current) return;
    paymentUpdateInProgress.current = true;
    setUpdatingPaymentId(paymentId);
    try {
      await updatePaymentStatus(paymentId, status);
    } finally {
      paymentUpdateInProgress.current = false;
      setUpdatingPaymentId("");
    }
  };

  const summary = useMemo(() => {
    const paid = payments
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const pending = payments
      .filter((p) => p.status === "Pending")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const refunded = payments
      .filter((p) => p.status === "Refunded")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const gstCollected = payments
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + Number(p.gstAmount || 0), 0);

    return { paid, pending, refunded, gstCollected };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();

    return payments.filter((p) => {
      const matchesQ =
        !q ||
        (p.invoiceNo || "").toLowerCase().includes(q) ||
        (p.ownerName || "").toLowerCase().includes(q) ||
        (p.pgName || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "All" || p.status === statusFilter;

      const matchesType =
        typeFilter === "All" || p.type === typeFilter;

      return matchesQ && matchesStatus && matchesType;
    });
  }, [payments, search, statusFilter, typeFilter]);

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

          <ThemedDropdown
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            <option value="All">All Types</option>
            <option value="Subscription">Subscription</option>
            <option value="Platform Commission">Platform Commission</option>
            <option value="Setup Fee">Setup Fee</option>
          </ThemedDropdown>

          <ThemedDropdown
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            size="md"
            buttonClassName="text-sm font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
          </ThemedDropdown>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download size={16} /> Export
        </button>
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
                            disabled={Boolean(updatingPaymentId)}
                            onClick={() => handlePaymentStatusUpdate(pay.id, "Paid")}
                            title="Mark Paid"
                            aria-label={`Mark payment ${pay.invoiceNo} paid`}
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60"
                          >
                            {updatingPaymentId === pay.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                          </button>
                        )}

                        {pay.status === "Paid" && (
                          <button
                            type="button"
                            disabled={Boolean(updatingPaymentId)}
                            onClick={() => handlePaymentStatusUpdate(pay.id, "Refunded")}
                            title="Issue Refund"
                            aria-label={`Refund payment ${pay.invoiceNo}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600 disabled:cursor-wait disabled:opacity-60"
                          >
                            {updatingPaymentId === pay.id ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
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

      <InvoiceModal
        payment={invoicePayment}
        settings={settings}
        onClose={() => setInvoicePayment(null)}
      />
    </div>
  );
};

export default Payments;
