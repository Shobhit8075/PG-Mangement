import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';
import { LanguageSwitcher } from '../components/LanguageControls';

const isPhoneInput = (val) => /^[+\d\s()-]+$/.test(val.trim());

const Login = () => {
  const { login, platformName } = useAuth();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();

    if (!cleanId || !password) {
      setError('Please enter your email or phone number and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await login(cleanId, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to login. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const showPhoneIcon = identifier.trim().length > 0 && isPhoneInput(identifier);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 sm:p-4">
      <div className="flex min-h-screen w-full flex-col justify-between overflow-hidden bg-slate-50 sm:min-h-0 sm:max-w-[440px] sm:rounded-3xl sm:border sm:border-slate-200 sm:shadow-xl">
        <div className="space-y-2 bg-white px-6 pt-4">
          <LanguageSwitcher />
        </div>
        {/* Indigo Console Header */}
        <div className="border-b border-slate-200 bg-white px-6 pt-8 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{platformName}</h1>
              <p className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
                {t('PG Owner Console')}
              </p>
            </div>
          </div>
          <h2 className="mt-6 text-xl font-bold tracking-tight text-slate-900">
            {t('Sign in to your account')}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {t('Manage your PG properties, rooms, tenant applications, and rent ledger.')}
          </p>
        </div>

        {/* Form Body */}
        <div className="flex-1 bg-white px-6 pt-6 pb-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {t(error)}
              </div>
            )}

            <div>
              <label htmlFor="identifier" className="block text-xs font-semibold text-slate-700">
                {t('Email or Phone Number')}
              </label>
              <div className="mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                {showPhoneIcon ? (
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t('Enter your email or phone number')}
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                {t('Password')}
              </label>
              <div className="mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('Enter your password')}
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={t(showPassword ? 'Hide password' : 'Show password')}
                  className="text-slate-400 transition hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowHelp((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                {t('Forgot Password?')}
              </button>
            </div>

            {showHelp && (
              <p className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
                {t('Please contact your Super Admin to reset your password or activate your owner account.')}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('Signing in...')}
                </>
              ) : (
                <>
                  {t('Sign In')}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-slate-500">
            {t('Account credentials are issued by')} <span className="font-semibold text-indigo-600">{platformName} Super Admin</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
