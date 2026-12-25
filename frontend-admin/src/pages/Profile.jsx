import { useState } from 'react';
import {
  Crown,
  ChevronRight,
  CircleHelp,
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
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';
import { NavLink } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageControls';

const PROFILE_NAVIGATION = [
  { to: '/', label: 'Dashboard', description: 'View your daily activity and summary', icon: Home, tone: 'bg-emerald-100 text-emerald-700' },
  { to: '/pg-management', label: 'Manage PGs', description: 'Add and organize your PG properties', icon: Building2, tone: 'bg-indigo-100 text-indigo-700' },
  { to: '/rooms', label: 'Room & Bed Management', description: 'Manage rooms, beds, and availability', icon: BedDouble, tone: 'bg-violet-100 text-violet-700' },
  { to: '/applications', label: 'Paying Guest Applications', description: 'Review and manage tenant requests', icon: FileText, tone: 'bg-amber-100 text-amber-700' },
  { to: '/ledger', label: 'Ledger & Payments', description: 'Track rent, payments, and dues', icon: ReceiptIndianRupee, tone: 'bg-rose-100 text-rose-700' },
  { to: '/support', label: 'Help & Support', description: 'Raise and track support tokens', icon: CircleHelp, tone: 'bg-sky-100 text-sky-600' },
];

const makeProfileForm = (admin) => ({
  name: admin?.name || '',
  phone: admin?.phone || '',
  address: admin?.address || '',
  city: admin?.city || '',
  gstin: admin?.gstin || '',
});

const Profile = () => {
  const { admin, logout, setAdmin } = useAuth();
  const { t } = useLanguage();

  const [profileForm, setProfileForm] = useState(() => makeProfileForm(admin));
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const subscription = admin?.subscription || null;

  const handleEditProfile = () => {
    setProfileForm(makeProfileForm(admin));
    setError('');
    setToast('');
    setEditingProfile(true);
  };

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

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}
      {toast && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {t(toast)}
        </div>
      )}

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
          <button
            type="button"
            onClick={handleEditProfile}
            className="ml-auto shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            {t('Edit')}
          </button>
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
        </dl>


        <div className="mt-4 border-t border-slate-100 pt-4">
          {editingProfile && (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t('Full Name')}</label>
                <input type="text" required disabled={savingProfile} value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t('Phone')}</label>
                <input type="tel" disabled={savingProfile} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder={t('Phone')} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70" />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {t('Address')}</label>
                <input type="text" disabled={savingProfile} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} placeholder={t('Business address')} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t('City')}</label>
                  <input type="text" disabled={savingProfile} value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} placeholder={t('City')} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70" />
                </div>
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700"><ReceiptText className="h-3.5 w-3.5 text-slate-400" /> {t('GSTIN')}</label>
                  <input type="text" disabled={savingProfile} value={profileForm.gstin} onChange={(e) => setProfileForm({ ...profileForm, gstin: e.target.value })} placeholder="29ABCDE1234F1Z5" className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={savingProfile} onClick={() => { setProfileForm(makeProfileForm(admin)); setEditingProfile(false); }} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60">{t('Cancel')}</button>
                <button type="submit" disabled={savingProfile} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"><Save className="h-3.5 w-3.5" />{savingProfile ? t('Saving...') : t('Save Details')}</button>
              </div>
            </form>
          )}
        </div>
      </section>

      <section className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Crown className="h-4 w-4 shrink-0 text-indigo-600" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">{t('Subscription')}</p>
            <p className="truncate text-[11px] text-slate-500">
              {subscription ? `${subscription.planName} · ${t(subscription.status)}` : t('No active subscription')}
            </p>
          </div>
        </div>
        <NavLink to="/subscription" className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700">
          {t('Subscription')}
        </NavLink>
      </section>

      <section className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800">
            <Languages className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>{t('Language')}</span>
          </div>
          <LanguageSwitcher
            compact
            className="shrink-0"
            selectClassName="min-w-[132px] cursor-pointer bg-slate-50 font-semibold"
          />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900">{t('Workspace')}</h2>
          <p className="mt-1 text-xs text-slate-500">{t('Go to an area of your workspace.')}</p>
        </div>
        <nav aria-label={t('Workspace')} className="space-y-2">
          {PROFILE_NAVIGATION.map(({ to, label, description, icon: Icon, tone }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `flex min-h-[66px] items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                isActive ? 'border-indigo-200 bg-indigo-50' : 'border-slate-100 bg-slate-50/80 hover:border-indigo-100 hover:bg-indigo-50/50'
              }`}
            >
              {({ isActive }) => (
                <>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs font-semibold ${isActive ? 'text-indigo-700' : 'text-slate-800'}`}>{t(label)}</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-slate-500">{t(description)}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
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
