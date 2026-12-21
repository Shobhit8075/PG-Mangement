import { useNavigate } from "react-router-dom";
import {
  Crown,
  IndianRupee,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
  LifeBuoy,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";

const LINKS = [
  {
    name: "Subscriptions",
    desc: "Active owner plans, trials & renewals",
    path: "/subscriptions",
    icon: Crown,
    color: "bg-orange-50 text-orange-600",
  },
  {
    name: "Payments & Invoices",
    desc: "Revenue collections, GST & refunds",
    path: "/payments",
    icon: IndianRupee,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    name: "Reports & Analytics",
    desc: "City occupancy & CSV data exports",
    path: "/reports",
    icon: BarChart3,
    color: "bg-purple-50 text-purple-600",
  },
  {
    name: "Platform Settings",
    desc: "Branding, tax rules & payment gateways",
    path: "/settings",
    icon: Settings,
    color: "bg-slate-100 text-slate-700",
  },
  {
    name: "Support Tickets",
    desc: "Owner questions and issue tracking",
    path: "/support-tickets",
    icon: LifeBuoy,
    color: "bg-indigo-50 text-indigo-600",
  },
];

const More = () => {
  const navigate = useNavigate();
  const { logout } = useAdmin();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-200 hover:shadow-xs"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-slate-400" />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        <LogOut size={17} />
        Sign Out of Super Admin
      </button>
    </div>
  );
};

export default More;
