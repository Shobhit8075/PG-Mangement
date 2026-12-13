import { useState } from 'react';

const TABS = [
  { key: 'day', label: 'Day' },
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
  const [range, setRange] = useState('day');
  const [activeIdx, setActiveIdx] = useState(null);

  const items = chart[range] || [];
  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const maxVal = Math.max(...items.map((item) => Number(item.amount) || 0), 1);

  const handleTabChange = (key) => {
    setRange(key);
    setActiveIdx(null);
  };

  return (
    <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Fee Collection</h3>
          <p className="text-xs text-slate-500">
            Total ({range}): <span className="font-semibold text-[#163f2c]">{formatCurrency(total)}</span>
          </p>
        </div>

        {/* Day / Week / Month Tabs */}
        <div
          role="tablist"
          aria-label="Fee collection timeframe"
          className="inline-flex rounded-xl bg-[#f3efe6] p-1"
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
                    ? 'bg-[#163f2c] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="mt-5">
        <div className="relative flex h-44 items-end justify-between gap-2 border-b border-stone-200 pt-6 pb-2 sm:gap-4">
          {/* Subtle Horizontal Guide Lines */}
          <div className="pointer-events-none absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between">
            <div className="border-t border-dashed border-stone-200/80" />
            <div className="border-t border-dashed border-stone-200/80" />
            <div className="border-t border-dashed border-stone-200/80" />
          </div>

          {items.map((item, idx) => {
            const amount = Number(item.amount) || 0;
            const heightPct = amount > 0 ? Math.max(Math.round((amount / maxVal) * 100), 10) : 4;
            const isHighlighted = activeIdx === idx || (activeIdx === null && idx === items.length - 1);

            return (
              <button
                key={`${range}-${item.label}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
              >
                {/* Value label above bar */}
                <span
                  className={`mb-1.5 text-[10px] font-semibold transition sm:text-xs ${
                    isHighlighted ? 'text-[#163f2c]' : 'text-slate-400 group-hover:text-slate-700'
                  }`}
                >
                  {amount > 0 ? formatShortCurrency(amount) : '₹0'}
                </span>

                {/* Bar */}
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                    amount === 0
                      ? 'bg-stone-200'
                      : isHighlighted
                        ? 'bg-[#163f2c] shadow-sm'
                        : 'bg-[#163f2c]/65 group-hover:bg-[#163f2c]/85'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="mt-2 flex items-center justify-between gap-2 sm:gap-4">
          {items.map((item, idx) => {
            const isHighlighted = activeIdx === idx || (activeIdx === null && idx === items.length - 1);
            return (
              <span
                key={`label-${range}-${item.label}`}
                className={`flex-1 truncate text-center text-[11px] font-medium ${
                  isHighlighted ? 'font-semibold text-[#163f2c]' : 'text-slate-500'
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
