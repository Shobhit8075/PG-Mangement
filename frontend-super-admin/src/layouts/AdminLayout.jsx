import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNavbar from "../components/BottomNavbar";
import Sidebar from "../components/Sidebar";
import ToastContainer from "../components/ToastContainer";
import { useAdmin } from "../context/adminStore";

const PAGE_DESCRIPTIONS = {
  "/": "Real-time overview of PG owners, buildings, and platform revenue.",
  "/owners": "Verify KYC, manage subscriptions, and oversee PG owner accounts.",
  "/pg-management": "Inspect, approve, and monitor PG properties and bed occupancy.",
  "/plans": "Configure SaaS subscription tiers, pricing, and bed limits.",
  "/subscriptions": "Track active owner plans, renewals, trials, and expirations.",
  "/payments": "Monitor subscription collections, platform commissions, and GST invoices.",
  "/staff": "Manage internal StayEase super admin & operations team permissions.",
  "/reports": "Analyze city growth, occupancy trends, and export financial reports.",
  "/settings": "Configure platform branding, tax rules, payment gateways, and security.",
  "/more": "Quick access to billing, administration, and platform controls.",
};

const AdminLayout = () => {
  const location = useLocation();
  const { settings } = useAdmin();

  const pageName =
    location.pathname === "/"
      ? "Dashboard"
      : location.pathname
          .split("/")
          .filter(Boolean)
          .pop()
          .replaceAll("-", " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

  const pageDescription =
    PAGE_DESCRIPTIONS[location.pathname] ||
    `Manage your ${settings.platformName || "StayEase"} platform.`;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-8">
      <Sidebar />

      <div className="lg:pl-64">
        <Navbar />
        <ToastContainer />

        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {pageName}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{pageDescription}</p>
          </div>

          <Outlet />
        </main>
      </div>

      <BottomNavbar />
    </div>
  );
};

export default AdminLayout;
