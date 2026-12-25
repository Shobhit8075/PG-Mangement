import { useEffect, useState } from 'react';
import { CalendarDays, Check, Crown, Mail, Phone, Sparkles, X, Zap } from 'lucide-react';
import api from '../api/client';
import { useLanguage } from '../context/languageStore';
import { useAuth } from '../context/useAuth';

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`;

const fetchSubscription = async () => {
  const response = await api.get('/owner/subscription');
  const data = response.data?.data;
  if (!data || !Array.isArray(data.availablePlans)) {
    throw new Error('Subscription response format is invalid.');
  }
  return data;
};

const getRemainingDays = (subscription) => {
  const apiValue = Number(subscription?.remainingDays);
  if (subscription?.remainingDays !== undefined && Number.isFinite(apiValue)) return apiValue;
  if (!subscription?.renewalDate) return null;
  const renewal = new Date(`${subscription.renewalDate}T00:00:00Z`);
  if (Number.isNaN(renewal.getTime())) return null;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((renewal.getTime() - today.getTime()) / 86400000));
};

const Subscription = () => {
  const { t } = useLanguage();
  const { admin, refreshProfile } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [redeemingPlanId, setRedeemingPlanId] = useState('');
  const [upgradePlan, setUpgradePlan] = useState(null);
  const [upgradeContact, setUpgradeContact] = useState(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState('');
  const remainingDays = getRemainingDays(subscription);

  const handlePlanAction = async (plan) => {
    const isFreePlan = Number(plan.amount) <= 0 || plan.cycle === 'Free Trial';
    if (!isFreePlan) {
      setUpgradePlan(plan);
      setUpgradeContact(null);
      setContactError('');
      setCheckoutError('');
      return;
    }

    setRedeemingPlanId(plan.id);
    setCheckoutNotice('');
    setCheckoutError('');
    try {
      const response = await api.post('/owner/subscription/redeem-free', {
        templateId: plan.id,
      });
      const data = await fetchSubscription();
      setSubscription(data.currentSubscription || response.data?.data?.subscription || null);
      setAvailablePlans(data.availablePlans);
      await refreshProfile();
      setCheckoutNotice('Free plan activated successfully');
    } catch (err) {
      setCheckoutError(
        err.response?.data?.message || t('Unable to activate this free plan.')
      );
    } finally {
      setRedeemingPlanId('');
    }
  };

  const handleContactSuperAdmin = async () => {
    setContactLoading(true);
    setContactError('');
    try {
      const response = await api.get('/owner/support/contact');
      const contact = response.data?.data;
      if (!contact?.supportEmail && !contact?.supportPhone) {
        throw new Error(t('Super Admin contact details are not available.'));
      }
      setUpgradeContact(contact);
    } catch (err) {
      setContactError(
        err.response?.data?.message ||
          err.message ||
          t('Unable to load Super Admin contact details.')
      );
    } finally {
      setContactLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchSubscription()
      .then((data) => {
        if (!active) return;
        setSubscription(data.currentSubscription || null);
        setAvailablePlans(data.availablePlans);
      })
      .catch((err) => {
        if (!active) return;
        if (admin?.subscription) setSubscription(admin.subscription);
        if (Array.isArray(admin?.availablePlans)) setAvailablePlans(admin.availablePlans);
        setError(
          err.response?.data?.message ||
            err.message ||
            'Unable to load subscription details. Please try again.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [admin?.subscription, admin?.availablePlans]);

  return (
    <div className="space-y-4 p-4 pb-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">
          {t('Billing')}
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">
          {t('Subscription Plans')}
        </h1>
      </div>

      {error && !subscription && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 to-slate-950 p-4 text-white shadow-lg shadow-slate-900/15">
        {loading ? (
          <div>
            <div className="h-5 w-36 animate-pulse rounded bg-white/10" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="h-16 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-16 animate-pulse rounded-2xl bg-white/10" />
            </div>
          </div>
        ) : error && !subscription ? (
          <div className="text-xs text-slate-300">{t('Subscription details could not be loaded.')}</div>
        ) : subscription ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-300">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">{t('Current Plan')}</p>
                  <p className="truncate text-sm font-bold">{subscription.planName}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-indigo-400/25 bg-indigo-400/15 px-2.5 py-1 text-[10px] font-bold text-indigo-200">
                {remainingDays ?? '-'} {t('days left')}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <p className="text-[10px] text-slate-400">{t('Valid From')}</p>
                <p className="mt-1 text-xs font-semibold">{subscription.startDate || '-'}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <p className="text-[10px] text-slate-400">{t('Valid Until')}</p>
                <p className="mt-1 text-xs font-semibold">{subscription.renewalDate || '-'}</p>
              </div>
            </div>

            <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
              <p className="text-[10px] text-slate-400">{t('Status')}</p>
              <p className="mt-1 text-xs font-bold uppercase text-indigo-300">{t(subscription.status)}</p>
            </div>

            <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-300">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">{t('Active Plan Remaining')}</p>
                  <p className="truncate text-xs font-bold">{subscription.planName}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-indigo-400/25 bg-indigo-400/15 px-2.5 py-1 text-[10px] font-bold text-indigo-200">
                {remainingDays ?? '-'} {t('days left')}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between px-1 text-xs text-slate-300">
              <div className="flex items-center gap-2"><Crown className="h-3.5 w-3.5 text-indigo-300" />{t(subscription.cycle)}</div>
              <p className="text-sm font-bold">{formatCurrency(subscription.amount)}</p>
            </div>
          </>
        ) : (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">{t('Current Plan')}</p>
            <p className="mt-2 text-sm font-bold">{t('No Active Subscription')}</p>
            <p className="mt-1 text-xs text-slate-400">{t('No active subscription is assigned to this account.')}</p>
          </div>
        )}
      </section>
      {!loading && (!error || Boolean(subscription)) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-900">
            {t('Available Plans')} ({availablePlans.length})
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">{t('Plans currently available from Super Admin')}</p>
          {checkoutNotice && <p role="status" className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">{t(checkoutNotice)}</p>}
          {checkoutError && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{t(checkoutError)}</p>}
          {error && availablePlans.length === 0 && (
            <p className="mt-2 text-xs text-rose-600">{t('Additional plan details could not be loaded.')}</p>
          )}
          {availablePlans.length ? (
            <div className="mt-3 space-y-3">
              {availablePlans.map((plan) => {
                const isCurrent = plan.id === subscription?.templateId || plan.id === subscription?.planId;
                const isFreePlan = Number(plan.amount) <= 0 || plan.cycle === 'Free Trial';
                const isRedeemed = isFreePlan && Boolean(plan.redeemed) && !isCurrent;
                const blockedByCurrentPlan = isFreePlan && Boolean(subscription) && !isCurrent;
                const isRedeeming = redeemingPlanId === plan.id;
                return (
                  <article key={plan.id} className={`overflow-hidden rounded-2xl border bg-white p-4 shadow-sm ${isCurrent ? 'border-indigo-300 ring-1 ring-indigo-100' : isRedeemed ? 'border-slate-200 bg-slate-50/70' : 'border-slate-200'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{plan.name}</h3>
                          {isCurrent && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700">{t('Current Plan')}</span>}
                          {isRedeemed && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-600">{t('Redeemed')}</span>}
                        </div>
                        {plan.tagline && <p className="mt-1 text-[11px] text-slate-500">{plan.tagline}</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xl font-extrabold tracking-tight text-indigo-700">{formatCurrency(plan.amount)}</p>
                        <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-400">{t(plan.cycle)}</p>
                      </div>
                    </div>
                    <div className="my-3 h-px bg-slate-100" />
                    <ul className="space-y-2">
                      <li className="flex items-center gap-2 text-[11px] text-slate-600"><Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" /><span>{t('Billing Cycle')}: <strong className="font-semibold text-slate-800">{t(plan.cycle)}</strong></span></li>
                      <li className="flex items-center gap-2 text-[11px] text-slate-600"><Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" /><span>{t('Duration')}: <strong className="font-semibold text-slate-800">{plan.durationDays} {t('days')}</strong></span></li>
                      <li className="flex items-center gap-2 text-[11px] text-slate-600"><Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" /><span>{t('Status')}: <strong className="font-semibold text-slate-800">{plan.active ? t('Active') : t('Archived')}</strong></span></li>
                      {plan.features?.map((feature) => <li key={feature} className="flex items-center gap-2 text-[11px] text-slate-600"><Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />{feature}</li>)}
                    </ul>
                    <button
                      type="button"
                      disabled={isCurrent || isRedeemed || blockedByCurrentPlan || isRedeeming}
                      onClick={() => handlePlanAction(plan)}
                      className={`mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center text-[11px] font-bold transition ${isCurrent || isRedeemed || blockedByCurrentPlan ? 'cursor-not-allowed bg-slate-100 text-slate-500' : 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 active:scale-[0.99]'}`}
                    >
                      {!isCurrent && !isRedeemed && !blockedByCurrentPlan && <Zap className="h-3.5 w-3.5" />}
                      {isRedeeming
                        ? t('Activating...')
                        : isCurrent
                          ? t('Current Plan')
                          : isRedeemed
                            ? t('Already Redeemed')
                            : blockedByCurrentPlan
                              ? t('Active plan already exists')
                              : isFreePlan
                                ? t('Redeem Free Plan')
                                : `${t('Upgrade')} (${formatCurrency(plan.amount)})`}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">{t('No plans are currently available.')}</p>
          )}
        </section>
      )}
      {upgradePlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setUpgradePlan(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-dialog-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="upgrade-dialog-title" className="text-base font-bold text-slate-900">
                  {t('Upgrade to')} {upgradePlan.name}?
                </h2>
                <p className="mt-2 text-sm leading-5 text-slate-600">
                  {t('Upgrading will expire your current plan. Any remaining validity may be lost.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpgradePlan(null)}
                aria-label={t('Close')}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {t('Contact the Super Admin to complete this upgrade.')}
            </p>
            {contactError && (
              <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {t(contactError)}
              </p>
            )}
            {upgradeContact && (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3">
                {upgradeContact.supportEmail && (
                  <a
                    href={`mailto:${upgradeContact.supportEmail}`}
                    className="flex items-center gap-2 text-sm font-medium text-indigo-700"
                  >
                    <Mail className="h-4 w-4" />
                    {upgradeContact.supportEmail}
                  </a>
                )}
                {upgradeContact.supportPhone && (
                  <a
                    href={`tel:${upgradeContact.supportPhone}`}
                    className="flex items-center gap-2 text-sm font-medium text-indigo-700"
                  >
                    <Phone className="h-4 w-4" />
                    {upgradeContact.supportPhone}
                  </a>
                )}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUpgradePlan(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t('Cancel')}
              </button>
              {!upgradeContact && (
                <button
                  type="button"
                  onClick={handleContactSuperAdmin}
                  disabled={contactLoading}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {contactLoading ? t('Loading...') : t('Contact Super Admin')}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Subscription;
