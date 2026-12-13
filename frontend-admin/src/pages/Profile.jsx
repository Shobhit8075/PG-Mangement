import { useState } from 'react';
import {
  Crown,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  Save,
  ShieldCheck,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';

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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    setSavingProfile(true);
    try {
      const res = await api.patch('/owner/auth/me', profileForm);
      if (res.data?.data) setAdmin(res.data.data);
      setToast('Profile updated successfully.');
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
    <div className="space-y-4 p-4">
      {/* Owner Identity Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">
            {admin?.name?.charAt(0)?.toUpperCase() || 'O'}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900">{admin?.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                {admin?.id}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {t(admin?.status || 'Active')}
              </span>
            </div>
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-slate-500">
              <Mail className="h-3.5 w-3.5" /> {t('Email')}
            </dt>
            <dd className="truncate font-semibold text-slate-800">{admin?.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-slate-500">
              <Phone className="h-3.5 w-3.5" /> {t('Phone')}
            </dt>
            <dd className="font-semibold text-slate-800">{admin?.phone || 'Not provided'}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5" /> {t('KYC Status')}
            </dt>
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
        <h2 className="text-sm font-bold text-slate-900">{t('Account Details')}</h2>
        <form onSubmit={handleSaveProfile} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">{t('Full Name')}</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-slate-400" /> {t('Address')}
            </label>
            <input
              type="text"
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              placeholder={t('Business address')}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">{t('City')}</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                placeholder={t('City')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <ReceiptText className="h-3.5 w-3.5 text-slate-400" /> {t('GSTIN')}
              </label>
              <input
                type="text"
                value={profileForm.gstin}
                onChange={(e) => setProfileForm({ ...profileForm, gstin: e.target.value })}
                placeholder="29ABCDE1234F1Z5"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? t('Saving...') : t('Save Details')}
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">{t('Change Password')}</h2>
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
