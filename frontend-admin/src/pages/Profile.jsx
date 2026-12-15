import { useEffect, useState } from 'react';
import {
  Crown,
  KeyRound,
  Languages,
  LogOut,
  Mail,
  Home,
  Building2,
  BedDouble,
  FileText,
  MapPin,
  Phone,
  ReceiptIndianRupee,
  ReceiptText,
  Save,
  ShieldCheck,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';
import { NavLink } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageControls';

const PROFILE_NAVIGATION = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/pg-management', label: 'Manage PGs', icon: Building2 },
  { to: '/rooms', label: 'Room & Bed Management', icon: BedDouble },
  { to: '/applications', label: 'Tenant Applications', icon: FileText },
  { to: '/ledger', label: 'Ledger & Payments', icon: ReceiptIndianRupee },
];

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const Profile = () => {
  const { admin, logout, setAdmin } = useAuth();
  const { t } = useLanguage();

  const [profileForm, setProfileForm] = useState({
    name: admin?.name || '',
    address: admin?.address || '',
    city: admin?.city || '',
    gstin: admin?.gstin || '',
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: admin?.name || '',
      address: admin?.address || '',
      city: admin?.city || '',
      gstin: admin?.gstin || '',
    });
  }, [admin]);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const subscription = admin?.subscription || null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    setSavingProfile(true);
    try {
      const res = await api.patch('/owner/auth/me', profileForm);
      if (res.data?.data) setAdmin(res.data.data);
      setToast('Profile updated successfully.');
      setEditingProfile(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    setSavingPassword(true);
    try {
      const res = await api.patch('/owner/auth/me/password', passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setToast(res.data?.message || 'Password updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-5 p-4 pb-8">
      <div className="px-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">
          {t('Account')}
        </p>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
          {t('Profile & Settings')}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {t('Manage your account, subscription, and preferences.')}
        </p>
      </div>

      {/* Account overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm shadow-indigo-200">
            {admin?.name?.charAt(0)?.toUpperCase() || 'O'}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900">{admin?.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                {admin?.id}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                {t(admin?.status || 'Active')}
              </span>
            </div>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-slate-500"><Mail className="h-3.5 w-3.5" />{t('Email')}</dt>
            <dd className="mt-1 truncate font-semibold text-slate-800">{admin?.email || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-slate-500"><Phone className="h-3.5 w-3.5" />{t('Phone')}</dt>
            <dd className="mt-1 truncate font-semibold text-slate-800">{admin?.phone || t('Not provided')}</dd>
          </div>
          <div className="col-span-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-slate-500"><ShieldCheck className="h-3.5 w-3.5" />{t('KYC Status')}</dt>
            <dd className="font-semibold text-slate-800">{t(admin?.kycStatus || 'Pending')}</dd>
          </div>
        </dl>
      </section>

      {/* Subscription Plan Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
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
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-center text-xs">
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

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {t(toast)}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      {/* Edit Account Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">{t('Account Details')}</h2>
          {!editingProfile && (
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              {t('Edit')}
            </button>
          )}
        </div>
        <form onSubmit={handleSaveProfile} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">{t('Full Name')}</label>
            <input
              type="text"
              required
              disabled={!editingProfile || savingProfile}
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-70"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-slate-400" /> {t('Address')}
            </label>
            <input
              type="text"
              disabled={!editingProfile || savingProfile}
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              placeholder={t('Business address')}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-70"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">{t('City')}</label>
              <input
                type="text"
                disabled={!editingProfile || savingProfile}
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                placeholder={t('City')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <ReceiptText className="h-3.5 w-3.5 text-slate-400" /> {t('GSTIN')}
              </label>
              <input
                type="text"
                disabled={!editingProfile || savingProfile}
                value={profileForm.gstin}
                onChange={(e) => setProfileForm({ ...profileForm, gstin: e.target.value })}
                placeholder="29ABCDE1234F1Z5"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>
          </div>
          {editingProfile && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => {
                  setProfileForm({ name: admin?.name || '', address: admin?.address || '', city: admin?.city || '', gstin: admin?.gstin || '' });
                  setEditingProfile(false);
                }}
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                {t('Cancel')}
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {savingProfile ? t('Saving...') : t('Save Details')}
              </button>
            </div>
          )}
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Languages className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">{t('Preferences')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t('Choose how the admin panel appears.')}
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800">{t('Language')}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{t('Select your preferred language.')}</p>
          </div>
          <LanguageSwitcher
            compact
            className="shrink-0"
            selectClassName="min-w-[132px] cursor-pointer bg-slate-50 font-semibold"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900">{t('Workspace')}</h2>
          <p className="mt-1 text-xs text-slate-500">{t('Go to an area of your workspace.')}</p>
        </div>
        <nav aria-label={t('Workspace')} className="-mx-2 space-y-1">
          {PROFILE_NAVIGATION.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{t(label)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50">
            <KeyRound className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t('Security')}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t('Keep your account secure.')}</p>
          </div>
        </div>
        <form onSubmit={handleChangePassword} className="mt-3 space-y-3">
          <input
            type="password"
            required
            placeholder={t('Current Password')}
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={t('New Password (min 8 chars)')}
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={t('Confirm New Password')}
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={savingPassword}
            className="h-10 w-full rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
          >
            {savingPassword ? t('Updating...') : t('Update Password')}
          </button>
        </form>
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={logout}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
      >
        <LogOut className="h-4 w-4" />
        {t('Sign Out')}
      </button>
    </div>
  );
};

export default Profile;
