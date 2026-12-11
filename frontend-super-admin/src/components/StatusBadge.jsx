const STATUS_STYLES = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Verified: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Trial: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  "Pending Review": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Refunded: "bg-slate-100 text-slate-700 ring-slate-600/20",
  Expired: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Suspended: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Failed: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const StatusBadge = ({ status }) => {
  const style =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-500/20";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
