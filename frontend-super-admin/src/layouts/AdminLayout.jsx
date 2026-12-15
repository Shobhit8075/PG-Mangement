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
  "/more": "Quick access to billing, administration, and platform controls.",
};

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

      {isPageTransitioning && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] overflow-hidden bg-slate-50"
        >
          <span className="sr-only">Loading page...</span>
          <div className="flex h-full animate-pulse">
            <aside
              aria-hidden="true"
              className="hidden w-64 shrink-0 flex-col gap-8 border-r border-slate-200 bg-white p-5 lg:flex"
            >
              <div className="h-9 w-36 rounded-lg bg-slate-200" />
              <div className="space-y-3">
                {Array.from({ length: 8 }, (_, index) => (
                  <div
                    key={index}
                    className={`h-10 rounded-xl ${
                      index === 0 ? "bg-indigo-100" : "bg-slate-100"
                    }`}
                  />
                ))}
              </div>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
              <header
                aria-hidden="true"
                className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8"
              >
                <div className="h-9 w-48 rounded-lg bg-slate-100" />
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-slate-100" />
                  <div className="hidden h-8 w-28 rounded-lg bg-slate-100 sm:block" />
                </div>
              </header>
              <main
                aria-hidden="true"
                className="mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-hidden p-4 sm:p-6"
              >
                <div className="space-y-2">
                  <div className="h-7 w-48 rounded-lg bg-slate-200" />
                  <div className="h-4 w-80 max-w-full rounded-lg bg-slate-100" />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="h-24 rounded-2xl bg-white" />
                  ))}
                </div>
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                  <div className="h-72 rounded-2xl bg-white" />
                  <div className="h-72 rounded-2xl bg-white" />
                </div>
                <div className="h-56 rounded-2xl bg-white" />
              </main>
              <footer
                aria-hidden="true"
                className="flex h-16 shrink-0 items-center justify-around border-t border-slate-200 bg-white lg:hidden"
              >
                {Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className="h-8 w-12 rounded-lg bg-slate-100" />
                ))}
              </footer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
