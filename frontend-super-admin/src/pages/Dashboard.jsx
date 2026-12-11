
// // import {
//   AreaChart,
//   Area,
//   XAxis,
//   YAxis,
//   CartesianGrid,
//   Tooltip,
//   ResponsiveContainer,
// } from "recharts";

// import StatCard from "../components/StatCard";

 
const owners = [
  {
    name: "Rahul Sharma",
    email: "rahul@gmail.com",
    pg: "Green Valley PG",
    status: "Active",
  },
  {
    name: "Amit Verma",
    email: "amit@gmail.com",
    pg: "Sunrise Hostel",
    status: "Active",
  },
  {
    name: "Priya Singh",
    email: "priya@gmail.com",
    pg: "Royal Residency",
    status: "Pending",
  },
  {
    name: "Vikas Kumar",
    email: "vikas@gmail.com",
    pg: "City Comfort PG",
    status: "Active",
  },
];

const Dashboard = () => {
  return (
    <div className="space-y-6">

      {/* Statistics
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total PG Owners"
          value="1,250"
          change="+12.5% from last month"
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Total PG Buildings"
          value="850"
          change="+8.2% from last month"
          icon={Building2}
          color="bg-purple-50 text-purple-600"
        />

        <StatCard
          title="Monthly Revenue"
          value="₹2,50,000"
          change="+18.4% from last month"
          icon={IndianRupee}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Active Subscriptions"
          value="720"
          change="+10.2% from last month"
          icon={Crown}
          color="bg-orange-50 text-orange-600"
        />

      </div> */}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800">
                Revenue Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Monthly subscription revenue
              </p>
            </div>

            <select className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none">
              <option>Last 7 Months</option>
              <option>This Year</option>
            </select>
          </div>

          {/* <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient
                    id="revenueGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopOpacity={0.3} />
                    <stop offset="95%" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  formatter={(value) => [
                    `₹${value.toLocaleString("en-IN")}`,
                    "Revenue",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer> */}
          {/* </div>
        </div> */}
        </div>

        {/* Subscription Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">

          <h2 className="font-bold text-slate-800">
            Subscription Summary
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current subscription status
          </p>

          <div className="my-8 flex justify-center">
            <div className="flex h-40 w-40 items-center justify-center rounded-full border-18 border-indigo-500 border-r-orange-400 border-b-slate-200">
              <div className="text-center">
                <h3 className="text-3xl font-bold">720</h3>
                <p className="text-xs text-slate-500">Active Plans</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {[
              ["Active", "720", "bg-indigo-500"],
              ["Expired", "180", "bg-slate-300"],
              ["Pending", "100", "bg-orange-400"],
            ].map(([name, value, color]) => (
              <div
                key={name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full ${color}`} />
                  <span className="text-sm text-slate-600">
                    {name}
                  </span>
                </div>

                <span className="font-semibold text-slate-800">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Owners */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-800">
              Recent PG Owners
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest registered PG owners
            </p>
          </div>

          <span className="cursor-pointer text-sm font-semibold text-indigo-600">
            View All
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-162.5 text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Owner</th>
                <th className="px-5 py-4">PG Name</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {owners.map((owner, index) => (
                <tr key={index} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {owner.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {owner.email}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-600">
                    {owner.pg}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        owner.status === "Active"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-orange-50 text-orange-600"
                      }`}
                    >
                      {owner.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
