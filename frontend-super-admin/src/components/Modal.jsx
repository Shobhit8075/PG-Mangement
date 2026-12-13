import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-7xl",
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-x-0 top-16 bottom-20 z-20 overflow-y-auto overscroll-contain bg-slate-50 lg:inset-y-0 lg:bottom-0 lg:left-64 lg:top-16"
      role="dialog"
      aria-modal="true"
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            aria-label="Back"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Back</span>
          </button>
        </div>
      </header>
      <main className={`mx-auto w-full ${maxWidth} px-4 py-6 sm:px-8 sm:py-8`}>
        {children}
      </main>
    </div>
  );
};

export default Modal;
