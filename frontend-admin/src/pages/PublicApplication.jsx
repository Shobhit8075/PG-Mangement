import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User,
  Users,
  ShieldCheck,
} from 'lucide-react';
import api from '../api/client';
import Skeleton from '../components/Skeleton';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const PublicApplicationHeader = ({ onBack, onNotifications, t }) => (
  <header className="sticky top-0 z-30 mx-auto flex h-16 w-full max-w-[440px] items-center justify-between border-b border-slate-200 bg-white px-4">
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label={t('Go back')}
        className="rounded-xl p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div>
          <span className="block text-sm font-bold tracking-tight text-slate-900">StayEase</span>
          <span className="block text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
            {t('Owner Console')}
          </span>
        </div>
      </div>
    </div>
    {onNotifications && (
      <button
        type="button"
        onClick={onNotifications}
        aria-label={t('Notifications')}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
      >
        <Bell className="h-4 w-4" />
      </button>
    )}
  </header>
);

const AadhaarUploadBox = ({ id, label, file, previewUrl, onChange, onRemove }) => {
  const { t } = useLanguage();
  return <div>
    <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
      {t(label)} <span className="font-normal text-slate-400">({t('Optional')})</span>
    </label>

    {previewUrl ? (
      <div className="relative mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <img
          src={previewUrl}
          alt={t(label)}
          className="h-36 w-full object-cover"
        />
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2">
          <span className="truncate text-xs text-slate-500">{file?.name}</span>
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('Remove')}
          </button>
        </div>
      </div>
    ) : (
      <label
        htmlFor={id}
        className="mt-1.5 flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-slate-50 px-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40"
      >
        <ImagePlus className="h-6 w-6 text-indigo-600" />
        <span className="mt-1.5 text-xs font-semibold text-slate-800">{t('Upload')} {t(label)}</span>
        <span className="mt-0.5 text-[11px] text-slate-500">{t('JPG, PNG or WEBP (max 5 MB)')}</span>
      </label>
    )}

    <input
      id={id}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={onChange}
      className="sr-only"
    />
  </div>;
};

const PublicApplication = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { admin } = useAuth();
  const { t } = useLanguage();

  const isAdminFlow = Boolean(admin && location.state?.fromAdmin);
  const returnTo = location.state?.returnTo || '/properties';
  const handleBack = () => {
    if (isAdminFlow) {
      navigate(returnTo);
    } else if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };
  const handleOpenNotifications = admin ? () => navigate('/notifications') : null;

  const [pgState, setPgState] = useState({ slug: '', pg: null, error: '' });
  const loadingPg = pgState.slug !== slug;
  const pg = loadingPg ? null : pgState.pg;
  const pgError = loadingPg ? '' : pgState.error;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [aadhaarFront, setAadhaarFront] = useState(null);
  const [aadhaarFrontUrl, setAadhaarFrontUrl] = useState('');
  const [aadhaarBack, setAadhaarBack] = useState(null);
  const [aadhaarBackUrl, setAadhaarBackUrl] = useState('');

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get(`/applications/public/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setPgState({ slug, pg: res.data?.data?.pg || null, error: '' });
        }
      })
      .catch((err) => {
        if (active) {
          setPgState({
            slug,
            pg: null,
            error: err.response?.data?.message || 'PG application form not found.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    return () => {
      if (aadhaarFrontUrl) URL.revokeObjectURL(aadhaarFrontUrl);
      if (aadhaarBackUrl) URL.revokeObjectURL(aadhaarBackUrl);
    };
  }, [aadhaarFrontUrl, aadhaarBackUrl]);

  const handleFilePick = (side) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Only JPG, PNG, and WEBP image files are allowed.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFormError('Aadhaar photo size must be 5 MB or less.');
      return;
    }

    setFormError('');
    const url = URL.createObjectURL(file);

    if (side === 'front') {
      if (aadhaarFrontUrl) URL.revokeObjectURL(aadhaarFrontUrl);
      setAadhaarFront(file);
      setAadhaarFrontUrl(url);
    } else {
      if (aadhaarBackUrl) URL.revokeObjectURL(aadhaarBackUrl);
      setAadhaarBack(file);
      setAadhaarBackUrl(url);
    }
  };

  const removeFile = (side) => () => {
    if (side === 'front') {
      if (aadhaarFrontUrl) URL.revokeObjectURL(aadhaarFrontUrl);
      setAadhaarFront(null);
      setAadhaarFrontUrl('');
    } else {
      if (aadhaarBackUrl) URL.revokeObjectURL(aadhaarBackUrl);
      setAadhaarBack(null);
      setAadhaarBackUrl('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanFather = fatherName.trim();
    const digits = mobileNumber.replace(/\D/g, '');
    const validMobile = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!validMobile) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanFather.length < 2) {
      setFormError("Please enter your father's name.");
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('name', cleanName);
      payload.append('email', cleanEmail);
      payload.append('mobileNumber', mobileNumber.trim());
      payload.append('fatherName', cleanFather);
      if (aadhaarFront) payload.append('aadhaarFront', aadhaarFront);
      if (aadhaarBack) payload.append('aadhaarBack', aadhaarBack);

      const res = await api.post(`/applications/public/${encodeURIComponent(slug)}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (isAdminFlow) {
        navigate(returnTo, {
          replace: true,
          state: { toast: `Application submitted for ${pg.name}.` },
        });
        return;
      }

      setSubmitted(res.data?.data?.application || { pgName: pg?.name, name: cleanName });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPg) {
    return (
      <div className="min-h-screen bg-slate-100">
        <PublicApplicationHeader onBack={handleBack} onNotifications={handleOpenNotifications} t={t} />
        <div className="mx-auto w-full max-w-[440px] space-y-4 p-4" aria-busy="true">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-4/5" />
          </section>
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </section>
        </div>
      </div>
    );
  }

  if (pgError || !pg) {
    return (
      <div className="min-h-screen bg-slate-100">
        <PublicApplicationHeader onBack={handleBack} onNotifications={handleOpenNotifications} t={t} />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
          <div className="w-full max-w-[440px] rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">{t('Form Unavailable')}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{t(pgError || 'Invalid PG link.')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <PublicApplicationHeader onBack={handleBack} onNotifications={handleOpenNotifications} t={t} />
      <main className="px-3 py-4 sm:py-8">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          <header className="bg-gradient-to-br from-indigo-600 to-indigo-700 px-5 py-6 text-white">
            <p className="text-[11px] font-semibold tracking-widest text-indigo-200 uppercase">
              {t('StayEase • Accommodation Form')}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight">{pg.name}</h1>
            <p className="mt-1 flex items-start gap-1.5 text-xs text-indigo-100/90">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-200" />
              <span>{pg.address}</span>
            </p>
          </header>

          {submitted ? (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">{t('Application Submitted')}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {t('Thank you,')} <span className="font-semibold text-slate-900">{submitted.name}</span>. {t('Your application for')} <span className="font-semibold text-indigo-600">{pg.name}</span> {t('has been received. The PG owner will contact you shortly.')}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 px-5 py-6" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {t(formError)}
                </div>
              )}

              <div>
                <label htmlFor="applicant-name" className="block text-xs font-semibold text-slate-700">
                  {t('Full Name')} *
                </label>
                <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                  <User className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    id="applicant-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('Enter your full name')}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="applicant-email" className="block text-xs font-semibold text-slate-700">
                  {t('Email')} *
                </label>
                <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    id="applicant-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('Enter your email address')}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="applicant-mobile" className="block text-xs font-semibold text-slate-700">
                  {t('Mobile Number')} *
                </label>
                <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    id="applicant-mobile"
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder={t('Enter 10-digit mobile number')}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="applicant-father" className="block text-xs font-semibold text-slate-700">
                  {t("Father's Name")} *
                </label>
                <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                  <Users className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    id="applicant-father"
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder={t("Enter father's full name")}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-1">
                <AadhaarUploadBox
                  id="aadhaar-front"
                  label="Aadhaar Card Front Photo"
                  file={aadhaarFront}
                  previewUrl={aadhaarFrontUrl}
                  onChange={handleFilePick('front')}
                  onRemove={removeFile('front')}
                />

                <AadhaarUploadBox
                  id="aadhaar-back"
                  label="Aadhaar Card Back Photo"
                  file={aadhaarBack}
                  previewUrl={aadhaarBackUrl}
                  onChange={handleFilePick('back')}
                  onRemove={removeFile('back')}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('Submitting Application...')}
                  </>
                ) : (
                  t('Submit Application')
                )}
              </button>
            </form>
          )}
        </div>
      </div>
      </main>
    </div>
  );
};

export default PublicApplication;
