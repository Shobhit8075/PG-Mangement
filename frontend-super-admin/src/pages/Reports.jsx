import { useMemo } from "react";
import { Download, Building2, Users, IndianRupee, TrendingUp } from "lucide-react";
import { useAdmin } from "../context/adminStore";
import RevenueChart from "../components/RevenueChart";
import { revenueSeriesYear } from "../data/mockData";
import { exportToCSV, formatINR } from "../utils/formatters";

const Reports = () => {
  const {
    owners,
    pgs,
    plans,
    subscriptionTemplates,
    subscriptions,
    payments,
    addToast,
  } = useAdmin();

  const cityBreakdown = useMemo(() => {
    const map = {};
    for (const pg of pgs) {
      if (!map[pg.city]) {
        map[pg.city] = { city: pg.city, count: 0, totalBeds: 0, occupiedBeds: 0 };
      }
      map[pg.city].count += 1;
      map[pg.city].totalBeds += pg.totalBeds;
      map[pg.city].occupiedBeds += pg.occupiedBeds;
    }
    return Object.values(map).sort((a, b) => b.totalBeds - a.totalBeds);
  }, [pgs]);

  const planRevenue = useMemo(() => {
    const activeSubscriptions = subscriptions.filter(
      (subscription) =>
        subscription.status === "Active" || subscription.status === "Trial"
    );
    const legacyPlans = plans.map((plan) => {
      const subs = activeSubscriptions.filter(
        (subscription) => subscription.planId === plan.id
      );
      return {
        name: plan.name,
        subscribers: subs.length,
        mrr: subs.length * plan.monthlyPrice,
      };
    });
    const templatePlans = subscriptionTemplates.map((template) => {
      const subs = activeSubscriptions.filter(
        (subscription) =>
          (subscription.templateId || subscription.planId) === template.id
      );
      const monthlyRevenue = subs.reduce((sum, subscription) => {
        if (subscription.cycle === "Yearly") return sum + subscription.amount / 12;
        if (subscription.cycle === "Weekly") return sum + (subscription.amount * 30) / 7;
        if (subscription.cycle === "Custom Day") {
          const durationDays = Number(subscription.durationDays) || 30;
          return sum + (subscription.amount * 30) / durationDays;
        }
        return sum + (subscription.cycle === "Free Trial" ? 0 : subscription.amount);
      }, 0);
      return {
        name: template.name,
        subscribers: subs.length,
        mrr: monthlyRevenue,
      };
    });
    return [...legacyPlans, ...templatePlans];
  }, [plans, subscriptionTemplates, subscriptions]);

  const totalBeds = pgs.reduce((s, p) => s + p.totalBeds, 0);
  const occupiedBeds = pgs.reduce((s, p) => s + p.occupiedBeds, 0);
  const avgOccupancy = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const totalMRR = planRevenue.reduce((s, p) => s + p.mrr, 0);

  const exportOccupancyReport = () => {
    exportToCSV(
      "stayease-pg-occupancy-report.csv",
      ["PG ID", "Property Name", "City", "Area", "Type", "Total Beds", "Occupied Beds", "Occupancy %", "Status"],
      pgs.map((pg) => [
        pg.id,
        pg.name,
        pg.city,
        pg.area,
        pg.type,
        pg.totalBeds,
        pg.occupiedBeds,
        pg.totalBeds ? `${Math.round((pg.occupiedBeds / pg.totalBeds) * 100)}%` : "0%",
        pg.status,
      ])
    );
    addToast("Downloaded PG Occupancy Report");
  };

  const exportFinancialReport = () => {
    exportToCSV(
      "stayease-financial-report.csv",
      ["Invoice", "Owner", "Type", "Method", "Amount", "GST", "Status", "Date"],
      payments.map((p) => [
        p.invoiceNo,
        p.ownerName,
        p.type,
        p.method,
        p.amount,
        p.gstAmount,
        p.status,
        p.date,
      ])
    );
    addToast("Downloaded Financial Ledger Report");
  };

  const exportOwnersReport = () => {
    exportToCSV(
      "stayease-owners-report.csv",
      ["ID", "Owner", "Email", "Address", "PGs", "Plan", "Monthly Spend", "Status"],
      owners.map((o) => [
        o.id,
        o.name,
        o.email,
        o.address || o.city,
        o.pgCount,
        o.planName,
        o.monthlySpend,
        o.status,
      ])
    );
    addToast("Downloaded PG Owners Report");
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Estimated MRR</span>
            <IndianRupee size={15} className="text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatINR(totalMRR)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Platform Occupancy</span>
            <TrendingUp size={15} className="text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {avgOccupancy}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Cities</span>
            <Building2 size={15} className="text-purple-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {cityBreakdown.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Verified Owners</span>
            <Users size={15} className="text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {owners.filter((o) => o.kycStatus === "Verified").length}/
            {owners.length}
          </p>
        </div>
      </div>

      {/* Annual Revenue Trend */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900">Annual Revenue Growth</h2>
            <p className="text-xs text-slate-500">
              12-month SaaS & platform commission performance
            </p>
          </div>
          <button
            type="button"
            onClick={exportFinancialReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download size={14} /> Export Revenue CSV
          </button>
        </div>
        <RevenueChart data={revenueSeriesYear} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* City Occupancy Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">
                City-wise Bed Capacity & Occupancy
              </h3>
              <p className="text-xs text-slate-500">
                Inventory distribution across active StayEase hubs
              </p>
            </div>
            <button
              type="button"
              onClick={exportOccupancyReport}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download size={13} /> CSV
            </button>
          </div>

          <div className="space-y-4">
            {cityBreakdown.map((item) => {
              const pct = item.totalBeds
                ? Math.round((item.occupiedBeds / item.totalBeds) * 100)
                : 0;
              return (
                <div key={item.city} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {item.city} ({item.count} {item.count === 1 ? "PG" : "PGs"})
                    </span>
                    <span className="text-slate-600">
                      {item.occupiedBeds}/{item.totalBeds} beds ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plan Revenue Mix & Exports */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <h3 className="font-bold text-slate-900">
              MRR Contribution by Plan
            </h3>
            <p className="text-xs text-slate-500">
              Active & trial subscriptions by tier
            </p>

            <div className="mt-4 space-y-3">
              {planRevenue.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.subscribers} active subscribers
                    </p>
                  </div>
                  <span className="text-sm font-bold text-indigo-600">
                    {formatINR(item.mrr)}/mo
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Downloadable CSV Exports
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportOwnersReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download size={14} /> Owners Directory
              </button>
              <button
                type="button"
                onClick={exportOccupancyReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download size={14} /> PG Occupancy
              </button>
              <button
                type="button"
                onClick={exportFinancialReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download size={14} /> GST & Invoices
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
