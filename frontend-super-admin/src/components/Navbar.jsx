import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  LogOut,
  Settings,
  RotateCcw,
  CheckCheck,
  Loader2,
  Users,
  IndianRupee,
  ShieldCheck,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import Modal from "./Modal";
import StatusBadge from "./StatusBadge";
import { formatINR } from "../utils/formatters";

const Navbar = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    owners,
    payments,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    settings,
    logout,
    resetDemoData,
  } = useAdmin();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [readingNotificationId, setReadingNotificationId] = useState("");
  const [resettingDemo, setResettingDemo] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const visibleNotifications = notifications.filter(
    (item) => item.route !== "/pg-management"
  );
  const unreadCount = visibleNotifications.filter((item) => item.unread).length;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { owners: [], payments: [] };

    return {
      owners: owners
        .filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.email.toLowerCase().includes(q) ||
            (o.address || o.city || "").toLowerCase().includes(q)
        )
        .slice(0, 4),
      payments: payments
        .filter(
          (p) =>
            p.invoiceNo.toLowerCase().includes(q) ||
            p.ownerName.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, owners, payments]);

  const adminName = currentUser?.name || settings.adminName || "Super Admin";
  const adminEmail = currentUser?.email || settings.adminEmail || "";
  const initials = adminName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleGoTo = (path) => {
    setSearchOpen(false);
    setSearchQuery("");
    navigate(path);
  };

  const handleMarkAllRead = async () => {
    if (markingAllRead || readingNotificationId) return;
    setMarkingAllRead(true);
    try {
      await markAllNotificationsRead();
    } finally {
      setMarkingAllRead(false);
    }
  };

  const handleNotificationClick = async (item) => {
    if (markingAllRead || readingNotificationId) return;
    setReadingNotificationId(item.id);
    try {
      await markNotificationRead(item.id);
      setNotifOpen(false);
      navigate(item.route);
    } finally {
      setReadingNotificationId("");
    }
  };

  const handleResetDemo = async () => {
    if (resettingDemo) return;
    setResettingDemo(true);
    try {
      await resetDemoData();
      setProfileOpen(false);
    } finally {
      setResettingDemo(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <ShieldCheck size={17} />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-indigo-600">
              {settings.platformName || "StayEase"}
            </h1>
            <p className="text-[10px] font-semibold tracking-wider text-slate-500">
              SUPER ADMIN
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500 transition hover:border-slate-300 hover:bg-white lg:flex lg:w-80"
        >
          <Search size={16} className="text-slate-400" />
          <span className="flex-1 text-left">Search owners, PGs, invoices...</span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
            Ctrl K
          </kbd>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="rounded-full p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Global search"
          >
            <Search size={20} />
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Notifications
                    </h4>
                    <p className="text-xs text-slate-500">
                      {unreadCount} unread alerts
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={markingAllRead || Boolean(readingNotificationId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {markingAllRead ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
                      {markingAllRead ? "Marking..." : "Mark all read"}
                    </button>
                  )}
                </div>

                <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {visibleNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      disabled={Boolean(readingNotificationId) || markingAllRead}
                      className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 ${
                        item.unread ? "bg-indigo-50/40" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          {item.title}
                        </p>
                        {readingNotificationId === item.id ? (
                          <Loader2 size={14} className="mt-0.5 shrink-0 animate-spin text-indigo-600" />
                        ) : item.unread && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{item.time}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-full p-1 pr-2 transition hover:bg-slate-100"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                {initials}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate-800">
                  {adminName}
                </p>
                <p className="text-[11px] text-slate-500">Super Admin</p>
              </div>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
                <div className="border-b border-slate-100 px-4 py-2.5">
                  <p className="text-xs font-bold text-slate-900">
                    {adminName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {adminEmail}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/profile");
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ShieldCheck size={15} />
                  My Profile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Settings size={15} />
                  Platform Settings
                </button>

                <button
                  type="button"
                  onClick={handleResetDemo}
                  disabled={resettingDemo}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                >
                  {resettingDemo ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                  {resettingDemo ? "Resetting..." : "Reset Demo Data"}
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut size={15} />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Search"
        subtitle="Jump directly to PG owners or invoices"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type an owner name, city, or invoice ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {!searchQuery.trim() ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ["Manage PG Owners", "/owners"],
                ["Subscriptions", "/subscriptions"],
                ["Payments & Invoices", "/payments"],
              ].map(([label, path]) => (
                <button
                  key={path}
                  type="button"
                  onClick={() => handleGoTo(path)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-left font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40"
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {searchResults.owners.length > 0 && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase">
                    <Users size={13} /> Owners
                  </p>
                  <div className="space-y-1">
                    {searchResults.owners.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => handleGoTo("/owners")}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{o.name}</p>
                          <p className="text-xs text-slate-500">
                            {o.city} · {o.email}
                          </p>
                        </div>
                        <StatusBadge status={o.status} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.payments.length > 0 && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase">
                    <IndianRupee size={13} /> Invoices
                  </p>
                  <div className="space-y-1">
                    {searchResults.payments.map((pay) => (
                      <button
                        key={pay.id}
                        type="button"
                        onClick={() => handleGoTo("/payments")}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {pay.invoiceNo} · {pay.ownerName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatINR(pay.amount)} · {pay.method}
                          </p>
                        </div>
                        <StatusBadge status={pay.status} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!searchResults.owners.length &&
                !searchResults.payments.length && (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No matching records for &ldquo;{searchQuery}&rdquo;
                  </p>
                )}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};

export default Navbar;
