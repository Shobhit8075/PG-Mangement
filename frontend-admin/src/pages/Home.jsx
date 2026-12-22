import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Clock,
  DoorOpen,
  FileText,
  IndianRupee,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import CollectionChart from '../components/CollectionChart';
import Skeleton from '../components/Skeleton';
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
      label: t('Free Rooms'),
      value: summary.availableRooms,
      icon: DoorOpen,
      tone: 'bg-indigo-50 text-indigo-600',
      to: '/rooms',
    },
    {
      label: t('Free Beds'),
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
      label: t('Pending Form Requests'),
      value: summary.pendingRequests,
      icon: FileText,
      tone: 'bg-rose-50 text-rose-600',
      to: '/applications',
      wideOnMobile: true,
    },
  ];

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-sm font-semibold text-slate-700">
        {t('Welcome')}, {admin?.name?.split(' ')[0] || t('Owner')}!
      </h1>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <section aria-label={t("Today's summary")} className="grid grid-cols-2 gap-3">
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 ${
                  index === 4 ? 'col-span-2' : ''
                }`}
              >
                <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </section>
          <Skeleton className="h-56 rounded-2xl" />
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
