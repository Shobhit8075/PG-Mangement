import { useState } from 'react';
import { useLanguage } from '../context/languageStore';

const TABS = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const formatShortCurrency = (amount) => {
  const num = Number(amount || 0);
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return `₹${num}`;
};

const CollectionChart = ({ chart = { day: [], week: [], month: [] } }) => {
  const { t } = useLanguage();
  const [range, setRange] = useState('day');
  const [activeIdx, setActiveIdx] = useState(null);

  const items = chart[range] || [];
  const rangeLabel = TABS.find((tab) => tab.key === range)?.label || 'Today';
  const total = Number(items[items.length - 1]?.amount) || 0;
  const maxVal = Math.max(...items.map((item) => Number(item.amount) || 0), 1);

  const handleTabChange = (key) => {
    setRange(key);
    setActiveIdx(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{t('Payment Collection')}</h3>
          <p className="text-xs text-slate-500">
            {t('Collected')} ({t(rangeLabel)}):{' '}
            <span className="font-semibold text-indigo-600">{formatCurrency(total)}</span>
          </p>
        </div>

        {/* Day / Week / Month Tabs */}
        <div
          role="tablist"
          aria-label={t('Fee collection timeframe')}
          className="inline-flex rounded-xl bg-slate-100 p-1"
        >
          {TABS.map((tab) => {
            const active = range === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="mt-4">
        <div className="relative flex h-44 items-end justify-between gap-2 border-b border-slate-200 pt-6 pb-2">
          <div className="pointer-events-none absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-200" />
            <div className="border-t border-dashed border-slate-200" />
            <div className="border-t border-dashed border-slate-200" />
          </div>

          {items.map((item, idx) => {
            const amount = Number(item.amount) || 0;
            const heightPct = amount > 0 ? Math.max(Math.round((amount / maxVal) * 100), 10) : 4;
            const isHighlighted =
              activeIdx === idx || (activeIdx === null && idx === items.length - 1);

            return (
              <button
                key={`${range}-${item.label}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
              >
                <span
                  className={`mb-1.5 text-[10px] font-semibold transition ${
                    isHighlighted ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-700'
                  }`}
                >
                  {amount > 0 ? formatShortCurrency(amount) : '₹0'}
                </span>

                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                    amount === 0
                      ? 'bg-slate-200'
                      : isHighlighted
                        ? 'bg-indigo-600 shadow-sm'
                        : 'bg-indigo-400/75 group-hover:bg-indigo-600/90'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="mt-2 flex items-center justify-between gap-2">
          {items.map((item, idx) => {
            const isHighlighted =
              activeIdx === idx || (activeIdx === null && idx === items.length - 1);
            return (
              <span
                key={`label-${range}-${item.label}`}
                className={`flex-1 truncate text-center text-[11px] font-medium ${
                  isHighlighted ? 'font-semibold text-indigo-600' : 'text-slate-500'
                }`}
              >
                {item.label}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CollectionChart;
