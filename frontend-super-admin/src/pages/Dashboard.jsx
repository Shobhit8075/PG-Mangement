import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Building2,
  IndianRupee,
  Crown,
  CheckCircle2,
  Clock,
  BedDouble,
  ArrowUpRight,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import RevenueChart from "../components/RevenueChart";
import DonutChart from "../components/DonutChart";
import { revenueSeries7Months, revenueSeriesYear } from "../data/mockData";
import { formatDate, formatINR } from "../utils/formatters";

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    owners,
    pgs,
    subscriptions,
    payments,
    setOwnerStatus,
    setPgStatus,
  } = useAdmin();

  const [timeframe, setTimeframe] = useState("7m");

  const stats = useMemo(() => {
    const activeSubs = subscriptions.filter(
      (s) => s.status === "Active" || s.status === "Trial"
    ).length;
    const paidTotal = payments
      .filter((p) => p.status === "Paid")
      .reduce((sum, p) => sum + p.amount, 0);
    const totalBeds = pgs.reduce((sum, pg) => sum + pg.totalBeds, 0);
    const occupiedBeds = pgs.reduce((sum, pg) => sum + pg.occupiedBeds, 0);
    const occupancyRate = totalBeds
      ? Math.round((occupiedBeds / totalBeds) * 100)
      : 0;

    return {
      totalOwners: owners.length,
      activeOwners: owners.filter((o) => o.status === "Active").length,
      totalPgs: pgs.length,
      approvedPgs: pgs.filter((p) => p.status === "Approved").length,
      monthlyRevenue: paidTotal,
      activeSubs,
      occupancyRate,
      occupiedBeds,
      totalBeds,
    };
  }, [owners, pgs, subscriptions, payments]);

  const subscriptionBreakdown = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === "Active").length;
    const trial = subscriptions.filter((s) => s.status === "Trial").length;
    const pending = subscriptions.filter((s) => s.status === "Pending").length;
    const expired = subscriptions.filter(
      (s) => s.status === "Expired" || s.status === "Cancelled"
    ).length;

    return {
      active,
      segments: [
        { label: "Active", value: active, color: "bg-indigo-600", stroke: "#4f46e5" },
        { label: "Trial", value: trial, color: "bg-emerald-500", stroke: "#10b981" },
        { label: "Pending", value: pending, color: "bg-amber-400", stroke: "#fbbf24" },
        { label: "Expired", value: expired, color: "bg-slate-300", stroke: "#cbd5e1" },
      ],
    };
  }, [subscriptions]);

  const pendingApprovals = useMemo(() => {
    const pendingOwnersList = owners
      .filter((o) => o.status === "Pending")
      .map((o) => ({
        kind: "Owner",
        id: o.id,
        title: o.name,
        subtitle: `${o.city} · ${o.email}`,
        date: o.joinedAt,
      }));
    const pendingPgsList = pgs
      .filter((p) => p.status === "Pending Review")
      .map((p) => ({
        kind: "PG",
        id: p.id,
        title: p.name,
        subtitle: `${p.area}, ${p.city} · ${p.totalBeds} beds`,
        date: p.createdAt,
      }));
    return [...pendingPgsList, ...pendingOwnersList];
  }, [owners, pgs]);

  const chartData =
    timeframe === "1y" ? revenueSeriesYear : revenueSeries7Months;

  return (
    <div className="space-y-6">
      {/* KPI Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total PG Owners"
          value={stats.totalOwners}
          change={`${stats.activeOwners} verified & active`}
          icon={Users}
          color="bg-blue-50 text-blue-600"
          onClick={() => navigate("/owners")}
        />
        <StatCard
          title="Total PG Buildings"
          value={stats.totalPgs}
          change={`${stats.approvedPgs} approved · ${stats.occupancyRate}% bed occupancy`}
          icon={Building2}
          color="bg-purple-50 text-purple-600"
          onClick={() => navigate("/pg-management")}
        />
        <StatCard
          title="Collected Revenue"
          value={formatINR(stats.monthlyRevenue)}
          change="Subscriptions & platform commissions"
          icon={IndianRupee}
          color="bg-emerald-50 text-emerald-600"
          onClick={() => navigate("/payments")}
        />
        <StatCard
          title="Active Subscriptions"
          value={stats.activeSubs}
          change={`${subscriptions.length} total owner plans`}
          icon={Crown}
          color="bg-orange-50 text-orange-600"
          onClick={() => navigate("/subscriptions")}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Revenue Overview</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Monthly recurring subscription & commission revenue
              </p>
            </div>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="7m">Last 7 Months</option>
              <option value="1y">This Year (12 Months)</option>
            </select>
          </div>

          <RevenueChart data={chartData} />
        </div>

        {/* Subscription Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Subscription Summary</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Live breakdown across plans
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/subscriptions")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="my-5">
            <DonutChart
              segments={subscriptionBreakdown.segments}
              centerValue={subscriptionBreakdown.active}
              centerLabel="Active Plans"
            />
          </div>

          <div className="space-y-3">
            {subscriptionBreakdown.segments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.color}`} />
                  <span className="text-slate-600">{seg.label}</span>
                </div>
                <span className="font-semibold text-slate-900">{seg.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Pending Approvals + Recent PG Owners */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Pending Approvals */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Pending Approvals</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                KYC & property verifications requiring action
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              <Clock size={12} /> {pendingApprovals.length}
            </span>
          </div>

          {pendingApprovals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <CheckCircle2 size={28} className="text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                All caught up!
              </p>
              <p className="text-xs text-slate-500">
                No pending owner or PG verifications.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingApprovals.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-indigo-600 uppercase ring-1 ring-slate-200">
                        {item.kind}
                      </span>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Submitted {formatDate(item.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        item.kind === "Owner"
                          ? setOwnerStatus(item.id, "Active")
                          : setPgStatus(item.id, "Approved")
                      }
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between rounded-xl bg-indigo-50/60 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 font-medium text-indigo-900">
              <BedDouble size={15} className="text-indigo-600" />
              Platform Bed Occupancy
            </span>
            <span className="font-bold text-indigo-700">
              {stats.occupiedBeds}/{stats.totalBeds} ({stats.occupancyRate}%)
            </span>
          </div>
        </div>

        {/* Recent Owners Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h2 className="font-bold text-slate-900">Recent PG Owners</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Latest registered PG operators on StayEase
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/owners")}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5">City & PGs</th>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {owners.slice(0, 5).map((owner) => (
                  <tr
                    key={owner.id}
                    onClick={() => navigate("/owners")}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-900">
                        {owner.name}
                      </p>
                      <p className="text-xs text-slate-500">{owner.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">
                      <p className="font-medium text-slate-800">{owner.city}</p>
                      <p className="text-xs text-slate-500">
                        {owner.pgCount} {owner.pgCount === 1 ? "property" : "properties"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-700">
                      {owner.planName}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={owner.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
