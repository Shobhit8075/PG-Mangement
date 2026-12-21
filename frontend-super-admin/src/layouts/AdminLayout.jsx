import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNavbar from "../components/BottomNavbar";
import Sidebar from "../components/Sidebar";
import ToastContainer from "../components/ToastContainer";
import { useAdmin } from "../context/adminStore";

const PAGE_DESCRIPTIONS = {
  "/": "Real-time overview of PG owners, buildings, and platform revenue.",
  "/owners": "Verify KYC, manage subscriptions, and oversee PG owner accounts.",
  "/subscriptions": "Track active owner plans, renewals, trials, and expirations.",
  "/payments": "Monitor subscription collections, platform commissions, and GST invoices.",
  "/reports": "Analyze city growth, occupancy trends, and export financial reports.",
  "/profile": "View and update your Super Admin account profile.",
  "/settings": "Configure platform branding, tax rules, payment gateways, and security.",
  "/support-tickets": "Review and respond to owner support tokens.",
  "/more": "Quick access to billing, administration, and platform controls.",
};

const PageTransitionSkeleton = () => (
  <div role="status" aria-live="polite" className="animate-pulse space-y-6">
    <span className="sr-only">Loading page...</span>
    <div className="space-y-2">
      <div className="h-7 w-48 rounded-lg bg-slate-200" />
      <div className="h-4 w-80 max-w-full rounded-lg bg-slate-100" />
    </div>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-24 rounded-2xl border border-slate-200 bg-white"
        />
      ))}
    </div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
      <div className="h-72 rounded-2xl border border-slate-200 bg-white" />
      <div className="h-72 rounded-2xl border border-slate-200 bg-white" />
    </div>
    <div className="h-56 rounded-2xl border border-slate-200 bg-white" />
  </div>
);

const AdminLayout = () => {
  const location = useLocation();
  const { settings } = useAdmin();
  const [settledPath, setSettledPath] = useState(location.pathname);
  const isPageTransitioning = settledPath !== location.pathname;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!isPageTransitioning) return undefined;

    const timeoutId = window.setTimeout(() => {
      setSettledPath(location.pathname);
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [isPageTransitioning, location.pathname]);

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

        <main
          aria-busy={isPageTransitioning}
          className="mx-auto max-w-7xl p-4 sm:p-6"
        >
          {isPageTransitioning ? (
            <PageTransitionSkeleton />
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {pageName}
                </h1>
                <p className="mt-1 text-sm text-slate-500">{pageDescription}</p>
              </div>

              <Outlet />
            </>
          )}
        </main>
      </div>

      <BottomNavbar />
    </div>
  );
};

export default AdminLayout;
