import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useAdmin } from "../context/adminStore";

const ToastContainer = () => {
  const { toasts, dismissToast } = useAdmin();

  if (!toasts.length) return null;

  return (
    <div className="fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const isError = toast.type === "error";
        const isInfo = toast.type === "info";
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
        const accent = isError
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : isInfo
          ? "border-slate-200 bg-white text-slate-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800";

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition ${accent}`}
          >
            <div className="flex items-center gap-2.5">
              <Icon size={18} className="shrink-0" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
