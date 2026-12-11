const StatCard = ({
  title,
  value,
  change,
  icon: Icon,
  color = "bg-indigo-50 text-indigo-600",
  onClick,
}) => {
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full rounded-2xl border border-slate-200 bg-white p-5 text-left transition ${
        onClick ? "cursor-pointer hover:border-indigo-200 hover:shadow-sm" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
            <Icon size={21} />
          </div>
        )}
      </div>
      {change && (
        <p className="mt-3 text-xs font-medium text-slate-500">{change}</p>
      )}
    </Wrapper>
  );
};

export default StatCard;
