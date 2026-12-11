const DonutChart = ({ segments = [], centerLabel = "Active", centerValue = 0 }) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const arcs = segments.reduce((acc, seg) => {
    const previousFraction = acc.totalFraction;
    const fraction = seg.value / total;
    const dashLength = fraction * circumference;
    const dashOffset = -previousFraction * circumference;
    acc.items.push({ ...seg, dashLength, dashOffset });
    acc.totalFraction = previousFraction + fraction;
    return acc;
  }, { items: [], totalFraction: 0 }).items;

  return (
    <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
      <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="18"
        />
        {arcs.map((seg) => (
          <circle
            key={seg.label}
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke={seg.stroke}
            strokeWidth="18"
            strokeDasharray={`${seg.dashLength} ${circumference}`}
            strokeDashoffset={seg.dashOffset}
            strokeLinecap="butt"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-bold text-slate-900">{centerValue}</span>
        <span className="text-xs font-medium text-slate-500">{centerLabel}</span>
      </div>
    </div>
  );
};

export default DonutChart;
