import { Printer } from "lucide-react";
import Modal from "./Modal";
import StatusBadge from "./StatusBadge";
import { formatDate, formatINR } from "../utils/formatters";

const InvoiceModal = ({ payment, settings, onClose }) => (
  <>
    {payment && (
      <style>
        {`@media print {
          @page { margin: 12mm; }
          body * { visibility: hidden !important; }
          .invoice-print-area,
          .invoice-print-area * { visibility: visible !important; }
          .invoice-print-area {
            position: fixed !important;
            inset: 0 !important;
            z-index: 99999 !important;
            width: 100% !important;
            padding: 24px !important;
            overflow: visible !important;
            background: #fff !important;
          }
          .invoice-print-hide { display: none !important; }
        }`}
      </style>
    )}
    <Modal
      open={Boolean(payment)}
      onClose={onClose}
      title="Tax Invoice Preview"
      subtitle={payment?.invoiceNo || payment?.id}
      maxWidth="max-w-3xl"
    >
      {payment && (
        <div className="invoice-print-area space-y-5 bg-white text-sm">
          <div className="flex items-start justify-between rounded-xl bg-slate-50 p-4">
            <div>
              <p className="text-base font-bold text-indigo-600">
                {settings?.platformName || "StayEase"} Technologies Pvt. Ltd.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {settings?.companyAddress || "—"}
              </p>
              <p className="text-xs text-slate-500">
                {settings?.supportEmail || "—"}
              </p>
            </div>
            <StatusBadge status={payment.status} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Billed To</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {payment.ownerName}
              </p>
              <p className="text-slate-600">{payment.pgName || "—"}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Invoice Date</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {formatDate(payment.date)}
              </p>
              <p className="text-slate-600">{payment.method || "—"}</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <div className="flex justify-between px-4 py-3">
              <span className="text-slate-600">{payment.type} Charges</span>
              <span className="font-semibold text-slate-900">
                {formatINR(payment.amount - (payment.gstAmount || 0))}
              </span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <span className="text-slate-600">
                GST ({settings?.gstRate ?? 18}%)
              </span>
              <span className="font-semibold text-slate-900">
                {formatINR(payment.gstAmount || 0)}
              </span>
            </div>
            <div className="flex justify-between bg-slate-50 px-4 py-3 font-bold text-slate-900">
              <span>Total Invoice Amount</span>
              <span>{formatINR(payment.amount)}</span>
            </div>
          </div>

          <div className="invoice-print-hide flex justify-end">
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
  </>
);

export default InvoiceModal;
