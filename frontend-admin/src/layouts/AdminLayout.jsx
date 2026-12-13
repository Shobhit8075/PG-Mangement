import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  FileText,
  Home,
  LogOut,
  Menu,
  Plus,
  ReceiptIndianRupee,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';
import { LanguageSwitcher } from '../components/LanguageControls';

const BOTTOM_LEFT_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/properties', label: 'PGs', icon: Building2 },
];

const BOTTOM_RIGHT_NAV = [
  { to: '/ledger', label: 'Ledger', icon: ReceiptIndianRupee },
  { to: '/profile', label: 'Profile', icon: User },
];

const DRAWER_MENUS = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/pg-management', label: 'Manage PGs', icon: Building2 },
  { to: '/rooms', label: 'Room & Bed Management', icon: BedDouble },
  { to: '/applications', label: 'Tenant Applications', icon: FileText },
  { to: '/ledger', label: 'Ledger & Payments', icon: ReceiptIndianRupee },
  { to: '/profile', label: 'Owner Profile', icon: User },
];

const QUICK_ADD_ITEMS = [
  { label: 'Add PG Property', desc: 'Create or manage PG buildings', to: '/pg-management', icon: Building2 },
  { label: 'Rooms & Beds', desc: 'Configure rooms & bed rent', to: '/rooms', icon: BedDouble },
  { label: 'Record Payment', desc: 'Log rent or pending dues', to: '/ledger', icon: ReceiptIndianRupee },
  { label: 'Applications', desc: 'Approve or reject requests', to: '/applications', icon: ClipboardList },
];

const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const drawerCloseTimer = useRef(null);

  useEffect(() => () => {
    if (drawerCloseTimer.current) window.clearTimeout(drawerCloseTimer.current);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/owner/dashboard/home')
      .then((res) => {
        if (active) setUnreadCount(res.data?.data?.unreadNotifications || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const toggleNotifications = async () => {
    const nextState = !notifOpen;
    setNotifOpen(nextState);
    if (!nextState) return;

    try {
      const res = await api.get('/owner/dashboard/notifications');
      setNotifications(res.data?.data?.notifications || []);
      if (unreadCount > 0) {
        await api.patch('/owner/dashboard/notifications/read');
        setUnreadCount(0);
      }
    } catch {
      setNotifications([]);
    }
  };

  const openDrawer = () => {
    if (drawerCloseTimer.current) window.clearTimeout(drawerCloseTimer.current);
    setDrawerMounted(true);
    window.requestAnimationFrame(() => setDrawerOpen(true));
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    if (drawerCloseTimer.current) window.clearTimeout(drawerCloseTimer.current);
    drawerCloseTimer.current = window.setTimeout(() => setDrawerMounted(false), 300);
  };

  const handleQuickNavigate = (to) => {
    setAddSheetOpen(false);
    closeDrawer();
    navigate(to);
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Strictly Mobile-View App Frame */}
      <div className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col bg-slate-50 shadow-xl sm:border-x sm:border-slate-200">
        {/* Top Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              aria-label={t('Open menu')}
              className="rounded-xl p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-sm font-bold tracking-tight text-slate-900">
                  StayEase
                </span>
                <span className="block text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
                  {t('Owner Console')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label={t('Notifications')}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 text-slate-800 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">{t('Notifications')}</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-5 text-center text-xs text-slate-500">
                      {t('No notifications yet.')}
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (item.route) navigate(item.route);
                        }}
                        className="block w-full rounded-xl bg-slate-50 p-2.5 text-left transition hover:bg-indigo-50/60"
                      >
                        <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">{item.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          </div>
        </header>

        {/* Scrollable Mobile Content */}
        <main className="flex-1 pb-24">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label={t('Bottom navigation')}
          className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t border-slate-200 bg-white px-2 pt-1.5 pb-2 shadow-[0_-6px_20px_rgba(15,23,42,0.06)]"
        >
          <div className="grid grid-cols-5 items-end">
            {BOTTOM_LEFT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className="relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium"
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute -top-1.5 h-[3px] w-9 rounded-full bg-indigo-600" />
                      )}
                      <Icon
                        className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}
                      />
                      <span className={isActive ? 'font-semibold text-indigo-600' : 'text-slate-500'}>
                        {t(item.label)}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}

            {/* Center Plus Button */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => setAddSheetOpen(true)}
                aria-label={t('Quick add')}
                className="-mt-7 flex h-13 w-13 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg ring-4 ring-slate-50 transition hover:bg-indigo-700 active:scale-95"
              >
                <Plus className="h-6 w-6" />
              </button>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500">{t('Add')}</span>
            </div>

            {BOTTOM_RIGHT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium"
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute -top-1.5 h-[3px] w-9 rounded-full bg-indigo-600" />
                      )}
                      <Icon
                        className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}
                      />
                      <span className={isActive ? 'font-semibold text-indigo-600' : 'text-slate-500'}>
                        {t(item.label)}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Mobile Slide-Out Drawer */}
        {drawerMounted && (
          <div
            className={`fixed inset-0 z-50 mx-auto flex max-w-[440px] ${
              drawerOpen ? '' : 'pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={closeDrawer}
              aria-label={t('Close menu')}
              tabIndex={drawerOpen ? 0 : -1}
              className={`fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] transition-opacity duration-300 ease-out ${
                drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
            <aside
              aria-hidden={!drawerOpen}
              className={`relative z-10 flex w-72 max-w-[82%] flex-col justify-between bg-white p-5 text-slate-800 shadow-2xl transition-transform duration-300 ease-out ${
                drawerOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="block text-base font-bold text-slate-900">StayEase</span>
                      <span className="block text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
                        {admin?.name || t('Owner')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label={t('Close menu')}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-1">
                  <LanguageSwitcher />
                </div>

                <div className="mt-5 space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    {t('Workspace')}
                  </p>
                  {DRAWER_MENUS.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.to === '/'
                        ? location.pathname === '/'
                        : location.pathname.startsWith(item.to);
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => handleQuickNavigate(item.to)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                          active
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                        {t(item.label)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" />
                {t('Sign Out')}
              </button>
            </aside>
          </div>
        )}

        {/* Quick Actions Bottom Sheet */}
        {addSheetOpen && (
          <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
            <div
              onClick={() => setAddSheetOpen(false)}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            />
            <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{t('Quick Actions')}</h3>
                  <p className="text-xs text-slate-500">{t('Jump straight to key owner tasks')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddSheetOpen(false)}
                  aria-label={t('Close quick actions')}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {QUICK_ADD_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleQuickNavigate(item.to)}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{t(item.label)}</p>
                        <p className="text-[11px] text-slate-500">{t(item.desc)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLayout;
