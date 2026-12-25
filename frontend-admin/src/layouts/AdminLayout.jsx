import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  Home,
  ArrowLeft,
  Plus,
  ReceiptIndianRupee,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useLanguage } from '../context/languageStore';
import { useAuth } from '../context/useAuth';

const BOTTOM_LEFT_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/properties', label: 'PGs', icon: Building2 },
];

const BOTTOM_RIGHT_NAV = [
  { to: '/ledger', label: 'Ledger', icon: ReceiptIndianRupee },
  { to: '/profile', label: 'Profile', icon: User },
];

const QUICK_ADD_ITEMS = [
  { label: 'Add PG Property', desc: ' ', to: '/pg-management', icon: Building2 },
  { label: 'Rooms & Beds', desc: ' ', to: '/rooms', icon: BedDouble },
  { label: 'Record Payment', desc: ' ', to: '/ledger', icon: ReceiptIndianRupee },
  { label: 'Applications', desc: ' ', to: '/applications', icon: ClipboardList },
];

const AdminLayout = () => {
  const { t } = useLanguage();
  const { admin, platformName } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [planActive, setPlanActive] = useState(null);
  const fallbackPlanActive = Boolean(
    admin?.subscription && ['Active', 'Trial'].includes(admin.subscription.status)
  );
  useEffect(() => {
    let active = true;
    const refreshPlanStatus = () => {
      api.get('/owner/subscription')
        .then((res) => {
          if (!active) return;
          const current = res.data?.data?.currentSubscription;
          setPlanActive(Boolean(current && ['Active', 'Trial'].includes(current.status)));
        })
        .catch(() => {
          if (active) setPlanActive(fallbackPlanActive);
        });
    };
    refreshPlanStatus();
    window.addEventListener('focus', refreshPlanStatus);
    const refreshTimer = window.setInterval(refreshPlanStatus, 60_000);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshPlanStatus);
      window.clearInterval(refreshTimer);
    };
  }, [fallbackPlanActive, location.pathname]);

  useEffect(() => {
    let active = true;
    const refreshUnreadCount = () => {
      if (location.pathname === '/notifications') {
        setUnreadCount(0);
        return;
      }
      api.get('/owner/dashboard/home')
        .then((res) => {
          if (active) setUnreadCount(res.data?.data?.unreadNotifications || 0);
        })
        .catch(() => {});
    };
    refreshUnreadCount();
    window.addEventListener('focus', refreshUnreadCount);
    const refreshTimer = window.setInterval(refreshUnreadCount, 15_000);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshUnreadCount);
      window.clearInterval(refreshTimer);
    };
  }, [location.pathname]);

  const handleQuickNavigate = (to) => {
    setAddSheetOpen(false);
    navigate(to);
  };

  const isDashboard = location.pathname === '/';

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Strictly Mobile-View App Frame */}
      <div className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col bg-slate-50 shadow-xl sm:border-x sm:border-slate-200">
        {/* Top Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4">
          <div className="flex items-center gap-3">
            {!isDashboard && (
              <button
                type="button"
                onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}
                aria-label={t('Go back')}
                className="rounded-xl p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-sm font-bold tracking-tight text-slate-900">
                  {platformName}
                </span>
                <span className={`block text-[10px] font-semibold tracking-wider uppercase ${planActive ? 'text-indigo-600' : 'text-slate-500'}`}>
                  {planActive === null ? t('Checking plan...') : t(planActive ? 'Plan Active' : 'Plan Inactive')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => navigate('/notifications')}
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

        {/* Quick Actions Bottom Sheet */}
        {addSheetOpen && (
          <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
            <div
              onClick={() => setAddSheetOpen(false)}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            />
            <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white px-4 pb-7 pt-5 shadow-2xl">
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
              <div className="grid grid-cols-2 gap-2.5">
                {QUICK_ADD_ITEMS.map((item, index) => {
                  const Icon = item.icon;
                  const isRightSide = index % 2 === 1;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleQuickNavigate(item.to)}
                      className={`flex min-h-[68px] items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40 active:bg-indigo-50 ${isRightSide ? 'flex-row-reverse text-right' : ''}`}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold leading-tight text-slate-900">{t(item.label)}</p>
                        <p className="mt-0.5 line-clamp-1 text-[10px] leading-tight text-slate-500">{t(item.desc)}</p>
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
