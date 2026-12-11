import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  CreditCard,
  Crown,
  IndianRupee,
  UserCog,
  BarChart3,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";

const Sidebar = () => {
  const { owners, pgs, settings, apiConnected } = useAdmin();

  const pendingOwners = owners.filter((o) => o.status === "Pending").length;
  const pendingPgs = pgs.filter((p) => p.status === "Pending Review").length;

  const navGroups = [
    {
      label: "Overview",
      items: [{ name: "Dashboard", path: "/", icon: LayoutDashboard }],
    },
    {
      label: "Platform Operations",
      items: [
        {
          name: "PG Owners",
          path: "/owners",
          icon: Users,
          badge: pendingOwners || null,
        },
        {
          name: "PG Buildings",
          path: "/pg-management",
          icon: Building2,
          badge: pendingPgs || null,
        },
      ],
    },
    {
      label: "Billing & Revenue",
      items: [
        { name: "Plans", path: "/plans", icon: CreditCard },
        { name: "Subscriptions", path: "/subscriptions", icon: Crown },
        { name: "Payments", path: "/payments", icon: IndianRupee },
      ],
    },
    {
      label: "Administration",
      items: [
        { name: "Staff & Roles", path: "/staff", icon: UserCog },
        { name: "Reports", path: "/reports", icon: BarChart3 },
        { name: "Settings", path: "/settings", icon: Settings },
      ],
    },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <ShieldCheck size={20} />
        </div>
        <div>
          <span className="block text-lg font-bold tracking-tight text-slate-900">
            {settings.platformName || "StayEase"}
          </span>
          <span className="block text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
            Super Admin
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={18} />
                      {item.name}
                    </span>
                    {item.badge ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Platform Status
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {settings.maintenanceMode ? "Maintenance" : "Operational"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {pgs.length} PGs · {owners.length} Owners ·{" "}
            <span className={apiConnected ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
              {apiConnected ? "Live DB" : "Offline Demo"}
            </span>
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
