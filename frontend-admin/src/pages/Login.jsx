import { useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, Phone } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const isPhoneInput = (val) => /^[+\d\s()-]+$/.test(val.trim());

const BrandLogo = () => (
  <svg viewBox="0 0 64 56" className="h-14 w-16 text-[#d6b27c]" fill="none" aria-hidden="true">
    {/* House roof & walls */}
    <path
      d="M6 26L32 7L58 26M14 21V50H50V21"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M44 12V17" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    {/* Window */}
    <rect x="27" y="19" width="10" height="9" rx="1" fill="currentColor" opacity="0.9" />
    <path d="M32 19V28M27 23.5H37" stroke="#163f2c" strokeWidth="1.4" />
    {/* Bed */}
    <path d="M19 36V47M45 39V47M19 43H45" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="24.5" cy="37" r="2.6" fill="currentColor" />
    <path d="M29 37.5H41C42.7 37.5 44 38.8 44 40.5V43H29V37.5Z" fill="currentColor" />
  </svg>
);

const Login = () => {
  const { login } = useAuth();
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
    <div className="flex min-h-screen items-center justify-center bg-[#efeae1] sm:p-6">
      <div className="flex min-h-screen w-full flex-col overflow-hidden bg-[#faf7f2] sm:min-h-0 sm:max-w-[410px] sm:rounded-[30px] sm:shadow-2xl">
        {/* Top Green Header */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#17422f] via-[#153b2a] to-[#113122] px-6 pt-10 pb-14 text-center text-white">
          {/* Subtle building silhouette */}
          <svg
            viewBox="0 0 400 120"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full text-black/15"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M0 120V82H34V64H70V120H92V48H146V120H168V70H226V42H292V120H314V58H366V80H400V120Z" />
          </svg>

          <div className="relative z-10 flex flex-col items-center">
            <BrandLogo />
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-white">
              PG Manager
            </h1>
            <p className="mt-1 text-xs tracking-wide text-emerald-100/80">
              Smart PG Management Solution
            </p>
          </div>
        </div>

        {/* Overlapping Cream Card */}
        <div className="relative z-20 -mt-7 flex-1 rounded-t-[28px] bg-[#faf7f2] px-6 pt-7 pb-8">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-900">
            Welcome Back 👋
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">Login to your account</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="identifier" className="block text-xs font-semibold text-slate-700">
                Email / Phone Number
              </label>
              <div className="mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-3.5 transition focus-within:border-[#163f2c] focus-within:ring-2 focus-within:ring-[#163f2c]/15">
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
                  placeholder="Enter your email or phone number"
                  className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-3.5 transition focus-within:border-[#163f2c] focus-within:ring-2 focus-within:ring-[#163f2c]/15">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                className="text-xs font-medium text-[#184a34] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            {showHelp && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                Please contact your Super Admin to reset your password or update your login credentials.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#163f2c] text-sm font-semibold text-white shadow-sm transition hover:bg-[#113323] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-slate-500">
            Credentials are issued by your <span className="font-semibold text-[#163f2c]">Super Admin</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
