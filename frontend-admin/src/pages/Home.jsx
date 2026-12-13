import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Clock,
  DoorOpen,
  FileText,
  IndianRupee,
  Loader2,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import CollectionChart from '../components/CollectionChart';

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const AdminIllustration = () => (
  <svg viewBox="0 0 130 100" className="h-24 w-28 shrink-0 sm:h-28 sm:w-32" fill="none" aria-hidden="true">
    {/* Shield */}
    <path
      d="M95 14L115 22V41C115 54 106.5 64 95 69C83.5 64 75 54 75 41V22L95 14Z"
      fill="#275f44"
      opacity="0.7"
    />
    <path
      d="M88 41L93 46L103 35"
      stroke="#84d2a5"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Person */}
    <circle cx="58" cy="30" r="11" fill="#f7c8a4" />
    <path
      d="M47 28C47 20 53 16 60 17C67 18 70 23 69 29C65 24 53 23 47 28Z"
      fill="#1b2638"
    />
    <path
      d="M36 68C38 52 46 45 58 45C70 45 78 52 80 68H36Z"
      fill="#1d4d73"
    />
    <path d="M55 46L58 58L61 46" fill="#ffffff" />
    {/* Laptop */}
    <rect x="20" y="55" width="42" height="26" rx="3" fill="#dce3ea" />
    <circle cx="41" cy="68" r="2.5" fill="#94a3b8" />
    <rect x="16" y="81" width="52" height="4" rx="2" fill="#b8c4d0" />
  </svg>
);

const Home = () => {
  const { admin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/home')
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
      label: 'Available Rooms',
      value: summary.availableRooms,
      icon: DoorOpen,
      tone: 'bg-emerald-50 text-[#163f2c]',
      to: '/rooms',
    },
    {
      label: 'Available Beds',
      value: summary.availableBeds,
      icon: BedDouble,
      tone: 'bg-emerald-50 text-[#163f2c]',
      to: '/rooms',
    },
    {
      label: "Today's Collected",
      value: formatCurrency(summary.todayCollected),
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-[#163f2c]',
      to: '/ledger',
    },
    {
      label: 'To Collect Today',
      value: formatCurrency(summary.todayToCollect),
      icon: Clock,
      tone: 'bg-amber-50 text-amber-700',
      to: '/ledger',
    },
    {
      label: 'Pending Requests',
      value: summary.pendingRequests,
      icon: FileText,
      tone: 'bg-stone-100 text-[#163f2c]',
      to: '/applications',
      wideOnMobile: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome Admin Hero with Curved Gold/Cream Wave */}
      <section className="relative overflow-hidden bg-[#163f2c] text-white lg:rounded-3xl lg:shadow-md">
        <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-11 sm:px-7 sm:pt-6 sm:pb-12">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome {admin?.name?.split(' ')[0] || 'Admin'}!
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85 sm:text-sm">
              Here&apos;s what needs your attention today
            </p>
          </div>
          <AdminIllustration />
        </div>

        {/* Gold + Cream Wave Divider */}
        <svg
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full sm:h-10"
          aria-hidden="true"
        >
          <path
            d="M0,36 C360,92 1040,-4 1440,56 L1440,90 L0,90 Z"
            fill="#e2ad49"
          />
          <path
            d="M0,48 C380,96 1050,6 1440,64 L1440,90 L0,90 Z"
            fill="#faf7f2"
          />
        </svg>
      </section>

      <div className="space-y-5 px-4 pb-4 lg:px-0">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white py-12 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#163f2c]" />
            Loading today&apos;s overview...
          </div>
        ) : (
          <>
            {/* 5 Actionable Summary Cards */}
            <section aria-label="Today's summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.label}
                    to={card.to}
                    className={`flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#163f2c]/30 hover:shadow-md sm:p-4 ${
                      card.wideOnMobile ? 'col-span-2 xl:col-span-1' : ''
                    }`}
                  >
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold text-slate-900 sm:text-xl">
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
    </div>
  );
};

export default Home;
