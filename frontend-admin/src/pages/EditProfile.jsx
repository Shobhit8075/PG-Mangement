import { useState } from 'react';
import { KeyRound, MapPin, ReceiptText, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';

const getProfileForm = (profile) => ({
  name: profile?.name || '',
  address: profile?.address || '',
  city: profile?.city || '',
  gstin: profile?.gstin || '',
});

const EditProfile = () => {
  const { admin, setAdmin } = useAuth();
  const { t } = useLanguage();
  const [profileForm, setProfileForm] = useState(() => getProfileForm(admin));
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [editingPassword, setEditingPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setToast('');
    setSavingProfile(true);
    try {
      const res = await api.patch('/owner/auth/me', profileForm);
      if (res.data?.data) {
        setAdmin(res.data.data);
        setProfileForm(getProfileForm(res.data.data));
      }
      setToast('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setError('');
    setToast('');
    setSavingPassword(true);
    try {
      const res = await api.patch('/owner/auth/me/password', passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setToast(res.data?.message || 'Password updated successfully.');
      setEditingPassword(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const closePasswordEditor = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setEditingPassword(false);
    setError('');
  };

  return (
    <div className="space-y-3 p-3 pb-8">
      <header className="flex items-center gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
            {admin?.name}
          </p>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            {t('Edit Profile')}
          </h1>
        </div>
      </header>

      {toast && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {t(toast)}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-3">
        <h2 className="text-sm font-bold text-slate-900">{t('Account Details')}</h2>
        <form onSubmit={handleSaveProfile} className="mt-2 grid grid-cols-2 gap-x-2 gap-y-2">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700">
              {t('Full Name')}
            </label>
            <input
              id="profile-name"
              type="text"
              required
              disabled={savingProfile}
              value={profileForm.name}
              onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70"
            />
          </div>
          <div>
            <label htmlFor="profile-city" className="block text-xs font-semibold text-slate-700">
              {t('City')}
            </label>
            <input
              id="profile-city"
              type="text"
              disabled={savingProfile}
              value={profileForm.city}
              onChange={(event) => setProfileForm({ ...profileForm, city: event.target.value })}
              placeholder={t('City')}
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70"
            />
          </div>
          <div>
            <label htmlFor="profile-address" className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-slate-400" /> {t('Address')}
            </label>
            <input
              id="profile-address"
              type="text"
              disabled={savingProfile}
              value={profileForm.address}
              onChange={(event) => setProfileForm({ ...profileForm, address: event.target.value })}
              placeholder={t('Business address')}
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70"
            />
          </div>
          <div>
            <label htmlFor="profile-gstin" className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <ReceiptText className="h-3.5 w-3.5 text-slate-400" /> {t('GSTIN')}
            </label>
            <input
              id="profile-gstin"
              type="text"
              disabled={savingProfile}
              value={profileForm.gstin}
              onChange={(event) => setProfileForm({ ...profileForm, gstin: event.target.value })}
              placeholder="29ABCDE1234F1Z5"
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-70"
            />
          </div>
          <div className="col-span-2 flex gap-2">
            <Link
              to="/profile"
              className="flex h-9 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {t('Cancel')}
            </Link>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {savingProfile ? t('Saving...') : t('Save Details')}
            </button>
          </div>
        </form>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">{t('Password')}</h2>
              <span className="text-[11px] text-slate-400">({t('Optional')})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (editingPassword) {
                  closePasswordEditor();
                } else {
                  setError('');
                  setEditingPassword(true);
                }
              }}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              {t(editingPassword ? 'Cancel' : 'Update Password')}
            </button>
          </div>
          {editingPassword && (
            <form onSubmit={handleChangePassword} className="mt-3 grid grid-cols-2 gap-2">
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder={t('Current Password')}
                value={passwordForm.currentPassword}
                onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })}
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder={t('New Password (min 8 chars)')}
                value={passwordForm.newPassword}
                onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder={t('Confirm New Password')}
                value={passwordForm.confirmPassword}
                onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })}
                className="col-span-2 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="col-span-2 h-9 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingPassword ? t('Updating...') : t('Update Password')}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};

export default EditProfile;
