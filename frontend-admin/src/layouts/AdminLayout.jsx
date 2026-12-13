import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  Crown,
  FileText,
  Home,
  LogOut,
  Menu,
  Plus,
  ReceiptIndianRupee,
  User,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';

const BOTTOM_LEFT_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/properties', label: 'Properties', icon: Building2 },
];

const BOTTOM_RIGHT_NAV = [
  { to: '/ledger', label: 'Ledger', icon: ReceiptIndianRupee },
  { to: '/profile', label: 'Profile', icon: User },
];

const HAMBURGER_MENUS = [
  { to: '/pg-management', label: 'PG Management', icon: Building2 },
  { to: '/rooms', label: 'Room Management', icon: BedDouble },
  { to: '/applications', label: 'Applications', icon: FileText },
];

const QUICK_ADD_ITEMS = [
  { label: 'Add PG Property', desc: 'Create or manage PG buildings', to: '/pg-management', icon: Building2 },
  { label: 'Add Room / Bed', desc: 'Configure rooms & bed rent', to: '/rooms', icon: BedDouble },
  { label: 'Record Fee Payment', desc: 'Log rent or pending payment', to: '/ledger', icon: ReceiptIndianRupee },
  { label: 'New Application', desc: 'Review or add tenant request', to: '/applications', icon: ClipboardList },
];

const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/home')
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
      const res = await api.get('/dashboard/notifications');
      setNotifications(res.data?.data?.notifications || []);
      if (unreadCount > 0) {
        await api.patch('/dashboard/notifications/read');
        setUnreadCount(0);
      }
    } catch {
      setNotifications([]);
    }
  };

  const handleQuickNavigate = (to) => {
    setAddSheetOpen(false);
    setDrawerOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] text-slate-800 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:bg-[#163f2c] lg:p-5 lg:text-white">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <Crown className="h-6 w-6 text-[#e2ad49]" />
            <div>
              <p className="font-serif text-xl font-semibold tracking-tight">PG Manager</p>
              <p className="text-[11px] text-emerald-100/75">Admin Panel</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddSheetOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e2ad49] px-4 py-2.5 text-sm font-semibold text-[#113122] shadow-sm transition hover:bg-[#eab95d]"
          >
            <Plus className="h-4 w-4" />
            Quick Add
          </button>

          <nav className="space-y-1">
            {[...BOTTOM_LEFT_NAV, ...BOTTOM_RIGHT_NAV].map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}

            <p className="px-3.5 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-emerald-200/60 uppercase">
              Management
            </p>
            {HAMBURGER_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-emerald-100/85 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col pb-24 lg:pb-8">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#163f2c] px-4 text-white lg:border-b lg:border-stone-200 lg:bg-[#faf7f2] lg:px-8 lg:text-slate-900">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-1.5 hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <span className="text-lg font-semibold tracking-tight lg:hidden">PG Manager</span>
            <span className="hidden text-base font-bold text-slate-900 lg:inline">
              {admin?.name ? `${admin.name}'s Workspace` : 'Admin Dashboard'}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label="Notifications"
              className="relative rounded-full p-2 transition hover:bg-white/10 lg:border lg:border-stone-200 lg:bg-white lg:hover:bg-stone-50"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-stone-200 bg-white p-3 text-slate-800 shadow-xl sm:w-80">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
                  ) : (
                    notifications.map((item) => (
                      <div key={item._id} className="rounded-xl bg-[#faf7f2] p-2.5">
                        <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">{item.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 lg:px-8 lg:pt-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-[#faf7f2] px-2 pt-1 pb-2 shadow-[0_-6px_20px_rgba(0,0,0,0.06)] lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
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
                      <span className="absolute -top-1.5 h-[3px] w-10 rounded-full bg-[#163f2c]" />
                    )}
                    <Icon className={`h-5 w-5 ${isActive ? 'text-[#163f2c]' : 'text-slate-400'}`} />
                    <span className={isActive ? 'font-semibold text-[#163f2c]' : 'text-slate-500'}>
                      {item.label}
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
              aria-label="Quick add"
              className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#163f2c] text-white shadow-lg ring-4 ring-[#faf7f2] transition active:scale-95"
            >
              <Plus className="h-7 w-7" />
            </button>
            <span className="mt-0.5 text-[11px] font-medium text-slate-500">Add</span>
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
                      <span className="absolute -top-1.5 h-[3px] w-10 rounded-full bg-[#163f2c]" />
                    )}
                    <Icon className={`h-5 w-5 ${isActive ? 'text-[#163f2c]' : 'text-slate-400'}`} />
                    <span className={isActive ? 'font-semibold text-[#163f2c]' : 'text-slate-500'}>
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Mobile Hamburger Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col justify-between bg-[#163f2c] p-5 text-white shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-[#e2ad49]" />
                  <span className="font-serif text-lg font-semibold">PG Manager</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 space-y-1">
                <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-emerald-200/70 uppercase">
                  Management
                </p>
                {HAMBURGER_MENUS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => handleQuickNavigate(item.to)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-emerald-50 hover:bg-white/10"
                    >
                      <Icon className="h-4 w-4 text-[#e2ad49]" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-3 rounded-xl border border-white/15 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>
        </div>
      )}

      {/* Plus (+) Quick Add Modal / Sheet */}
      {addSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <div
            onClick={() => setAddSheetOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl bg-[#faf7f2] p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-base font-bold text-slate-900">Quick Actions</h3>
              <button
                type="button"
                onClick={() => setAddSheetOpen(false)}
                aria-label="Close quick actions"
                className="rounded-full p-1 text-slate-400 hover:bg-stone-200/60 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {QUICK_ADD_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleQuickNavigate(item.to)}
                    className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 text-left transition hover:border-[#163f2c]/40 hover:shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#163f2c]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
