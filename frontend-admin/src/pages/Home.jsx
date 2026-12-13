import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Clock,
  DoorOpen,
  FileText,
  IndianRupee,
  Loader2,
  Sparkles,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import CollectionChart from '../components/CollectionChart';
import { useLanguage } from '../context/languageStore';

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const Home = () => {
  const { admin } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/owner/dashboard/home')
      .then((res) => {
        if (active) setData(res.data?.data || null);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const summary = data?.summary || {
    availableRooms: 0,
    availableBeds: 0,
    todayCollected: 0,
    todayToCollect: 0,
    pendingRequests: 0,
  };

  const cards = [
    {
      label: t('Available Rooms'),
      value: summary.availableRooms,
      icon: DoorOpen,
      tone: 'bg-indigo-50 text-indigo-600',
      to: '/rooms',
    },
    {
      label: t('Available Beds'),
      value: summary.availableBeds,
      icon: BedDouble,
      tone: 'bg-violet-50 text-violet-600',
      to: '/rooms',
    },
    {
      label: t("Today's Collected"),
      value: formatCurrency(summary.todayCollected),
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-600',
      to: '/ledger',
    },
    {
      label: t('To Collect Today'),
      value: formatCurrency(summary.todayToCollect),
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600',
      to: '/ledger',
    },
    {
      label: t('Pending Requests'),
      value: summary.pendingRequests,
      icon: FileText,
      tone: 'bg-rose-50 text-rose-600',
      to: '/applications',
      wideOnMobile: true,
    },
  ];

  return (
    <div className="space-y-4 p-4">
      {/* Indigo Welcome Card */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-indigo-100 uppercase">
              <Sparkles className="h-3 w-3" />
              {t("Today's Snapshot")}
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight">
              {t('Welcome')}, {admin?.name?.split(' ')[0] || t('Owner')}!
            </h1>
            <p className="mt-1 text-xs text-indigo-100/90">
              {t("Here's what needs your attention across your PGs today.")}
            </p>
          </div>
          {admin?.subscription?.planName && (
            <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white">
              {admin.subscription.planName}
            </span>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          {t("Loading today's overview...")}
        </div>
      ) : (
        <>
          {/* 5 Actionable Summary Cards */}
          <section aria-label={t("Today's summary")} className="grid grid-cols-2 gap-3">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-indigo-300 hover:shadow-sm ${
                    card.wideOnMobile ? 'col-span-2' : ''
                  }`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold text-slate-900">
                      {card.value}
                    </p>
                    <p className="truncate text-xs font-medium text-slate-500">
                      {card.label}
                    </p>
                  </div>
                </Link>
              );
            })}
          </section>

          {/* Day / Week / Month Fee Collection Chart */}
          <CollectionChart chart={data?.chart} />
        </>
      )}
    </div>
  );
};

export default Home;
