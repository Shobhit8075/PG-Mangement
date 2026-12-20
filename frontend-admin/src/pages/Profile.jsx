import {
  Bell,
  Building2,
  Crown,
  FileText,
  Home,
  Languages,
  LogOut,
  Mail,
  BedDouble,
  Pencil,
  Phone,
  ReceiptIndianRupee,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';
import { Link, NavLink } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageControls';

const PROFILE_NAVIGATION = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/pg-management', label: 'Manage PGs', icon: Building2 },
  { to: '/rooms', label: 'Room & Bed Management', icon: BedDouble },
  { to: '/applications', label: 'Tenant Applications', icon: FileText },
  { to: '/ledger', label: 'Ledger & Payments', icon: ReceiptIndianRupee },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile & Settings', icon: UserRound },
];

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const Profile = () => {
  const { admin, logout } = useAuth();
  const { t } = useLanguage();

  const subscription = admin?.subscription || null;

  return (
    <div className="space-y-3 p-3 pb-8">
      <div className="px-1">
        <h1 className="text-lg font-bold tracking-tight text-slate-900">
          {t('Profile & Settings')}
        </h1>
      </div>

      {/* Account overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white shadow-sm shadow-indigo-200">
              {admin?.name?.charAt(0)?.toUpperCase() || 'O'}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900">{admin?.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {admin?.id}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  {t(admin?.status || 'Active')}
                </span>
            </div>
          </div>
          </div>
          <Link
            to="/profile/edit"
            aria-label={t('Edit Profile')}
            title={t('Edit Profile')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100"
          >
            <Pencil className="h-4 w-4" />
          </Link>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-slate-500"><Mail className="h-3 w-3" />{t('Email')}</dt>
            <dd className="mt-0.5 truncate font-semibold text-slate-800">{admin?.email || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-slate-500"><Phone className="h-3 w-3" />{t('Phone')}</dt>
            <dd className="mt-0.5 truncate font-semibold text-slate-800">{admin?.phone || t('Not provided')}</dd>
          </div>
        </dl>
      </section>

      {/* Subscription Plan Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">{t('Subscription Plan')}</h2>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {subscription?.planName || admin?.planName || t('No active plan')}
          </span>
        </div>

        {subscription ? (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 text-center text-xs">
              <div>
                <p className="text-slate-400">{t('Amount')}</p>
                <p className="mt-0.5 font-bold text-slate-900">{formatCurrency(subscription.amount)}</p>
              </div>
              <div>
                <p className="text-slate-400">{t('Cycle')}</p>
                <p className="mt-0.5 font-bold text-slate-900">{t(subscription.cycle)}</p>
              </div>
              <div>
                <p className="text-slate-400">{t('Started')}</p>
                <p className="mt-0.5 font-bold text-slate-900">{subscription.startDate}</p>
              </div>
              <div>
                <p className="text-slate-400">{t('Renewal')}</p>
                <p className="mt-0.5 font-bold text-slate-900">{subscription.renewalDate}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                {t(subscription.status)}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  subscription.autoRenew
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t('Auto-Renew')}: {subscription.autoRenew ? t('Enabled') : t('Off')}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            {t('Contact Super Admin to assign or renew a subscription plan.')}
          </p>
        )}
      </section>

      <section className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="flex min-w-0 items-center gap-2">
          <Languages className="h-4 w-4 shrink-0 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">{t('Language')}</h2>
        </div>
        <LanguageSwitcher
          compact
          className="shrink-0"
          selectClassName="min-w-[132px] cursor-pointer bg-slate-50 font-semibold"
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2">
          <h2 className="text-sm font-bold text-slate-900">{t('Workspace')}</h2>
        </div>
        <nav aria-label={t('Workspace')} className="grid grid-cols-1 gap-1">
          {PROFILE_NAVIGATION.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `flex min-h-10 items-center gap-2 rounded-xl px-2 text-xs font-medium transition ${
                isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span className="leading-tight">{t(label)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={logout}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
      >
        <LogOut className="h-4 w-4" />
        {t('Sign Out')}
      </button>
    </div>
  );
};

export default Profile;
