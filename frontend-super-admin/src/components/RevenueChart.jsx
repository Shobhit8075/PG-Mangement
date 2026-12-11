import { useState } from "react";
import { formatINR } from "../utils/formatters";

const RevenueChart = ({ data = [] }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No revenue data available
      </div>
    );
  }

  const width = 640;
  const height = 240;
  const padding = { top: 20, right: 20, bottom: 32, left: 56 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 10000);
  const roundedMax = Math.ceil(maxRevenue / 50000) * 50000 || 100000;

  const points = data.map((item, idx) => {
    const x =
      padding.left +
      (data.length === 1 ? plotW / 2 : (idx / (data.length - 1)) * plotW);
    const y = padding.top + plotH - (item.revenue / roundedMax) * plotH;
    return { ...item, x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padding.top + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padding.top + plotH).toFixed(
    1
  )} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(roundedMax * ratio),
    y: padding.top + plotH - ratio * plotH,
  }));

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 w-full overflow-visible select-none"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id="stayeaseRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={padding.left}
              y1={tick.y}
              x2={width - padding.right}
              y2={tick.y}
              stroke="#e2e8f0"
              strokeDasharray="3 3"
            />
            <text
              x={padding.left - 10}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-slate-400 text-[11px]"
            >
              {tick.value >= 100000
                ? `₹${(tick.value / 100000).toFixed(1)}L`
                : `₹${Math.round(tick.value / 1000)}k`}
            </text>
          </g>
        ))}

        <path d={areaPath} fill="url(#stayeaseRevGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padding.top}
            x2={activePoint.x}
            y2={padding.top + plotH}
            stroke="#c7d2fe"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {points.map((pt, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <g key={pt.label}>
              <text
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                className={`text-[11px] ${
                  isHovered ? "fill-indigo-600 font-semibold" : "fill-slate-400"
                }`}
              >
                {pt.label}
              </text>

              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6 : 3.5}
                className="fill-indigo-600 stroke-white"
                strokeWidth="2"
              />

              <rect
                x={pt.x - plotW / (data.length * 2)}
                y={padding.top}
                width={plotW / data.length}
                height={plotH + 24}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 right-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-md backdrop-blur"
        >
          <p className="font-semibold text-slate-800">{activePoint.label}</p>
          <p className="mt-0.5 text-indigo-600 font-bold">
            {formatINR(activePoint.revenue)}
          </p>
          <p className="text-slate-500">
            {activePoint.subscriptions} active plans
          </p>
        </div>
      )}
    </div>
  );
};

export default RevenueChart;
