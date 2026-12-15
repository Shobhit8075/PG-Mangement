// import { useMemo, useState } from "react";
// import { Plus, Check, Edit3, Users, Sparkles } from "lucide-react";
// import { useAdmin } from "../context/adminStore";
// import Modal from "../components/Modal";
// import { formatINR } from "../utils/formatters";

// const EMPTY_PLAN = {
//   id: "",
//   name: "",
//   tagline: "",
//   monthlyPrice: 2999,
//   yearlyPrice: 29990,
//   maxPgs: 3,
//   maxBeds: 200,
//   commissionPercent: 1.5,
//   popular: false,
//   featuresText: "Up to 3 PG properties\nAutomated rent reminders\nTenant KYC onboarding",
// };

// const Plans = () => {
//   const { plans, subscriptions, savePlan, togglePlanActive, addToast } =
//     useAdmin();

//   const [billingCycle, setBillingCycle] = useState("monthly");
//   const [modalOpen, setModalOpen] = useState(false);
//   const [form, setForm] = useState(EMPTY_PLAN);

//   const subscriberStats = useMemo(() => {
//     const map = {};
//     for (const plan of plans) {
//       const subs = subscriptions.filter(
//         (s) =>
//           s.planId === plan.id &&
//           (s.status === "Active" || s.status === "Trial")
//       );
//       map[plan.id] = {
//         count: subs.length,
//         mrr: subs.length * plan.monthlyPrice,
//       };
//     }
//     return map;
//   }, [plans, subscriptions]);

//   const openCreateModal = () => {
//     setForm(EMPTY_PLAN);
//     setModalOpen(true);
//   };

//   const openEditModal = (plan) => {
//     setForm({
//       id: plan.id,
//       name: plan.name,
//       tagline: plan.tagline,
//       monthlyPrice: plan.monthlyPrice,
//       yearlyPrice: plan.yearlyPrice,
//       maxPgs: plan.maxPgs,
//       maxBeds: plan.maxBeds,
//       commissionPercent: plan.commissionPercent,
//       popular: plan.popular,
//       featuresText: (plan.features || []).join("\n"),
//     });
//     setModalOpen(true);
//   };

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     if (!form.name.trim()) {
//       addToast("Plan name is required", "error");
//       return;
//     }
//     const features = form.featuresText
//       .split("\n")
//       .map((line) => line.trim())
//       .filter(Boolean);

//     savePlan({
//       id: form.id || undefined,
//       name: form.name.trim(),
//       tagline: form.tagline.trim(),
//       monthlyPrice: Number(form.monthlyPrice) || 0,
//       yearlyPrice: Number(form.yearlyPrice) || 0,
//       maxPgs: Number(form.maxPgs) || 1,
//       maxBeds: Number(form.maxBeds) || 50,
//       commissionPercent: Number(form.commissionPercent) || 0,
//       popular: Boolean(form.popular),
//       features,
//     });
//     setModalOpen(false);
//   };

//   return (
//     <div className="space-y-6">
//       {/* Header Bar */}
//       <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <h2 className="text-base font-bold text-slate-900">
//             SaaS Subscription Tiers
//           </h2>
//           <p className="text-xs text-slate-500">
//             Configure pricing, bed quotas, and platform commission rates for PG owners
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-3">
//           <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
//             <button
//               type="button"
//               onClick={() => setBillingCycle("monthly")}
//               className={`rounded-lg px-3 py-1.5 transition ${
//                 billingCycle === "monthly"
//                   ? "bg-white text-indigo-600 shadow-xs"
//                   : "text-slate-600"
//               }`}
//             >
//               Monthly
//             </button>
//             <button
//               type="button"
//               onClick={() => setBillingCycle("yearly")}
//               className={`rounded-lg px-3 py-1.5 transition ${
//                 billingCycle === "yearly"
//                   ? "bg-white text-indigo-600 shadow-xs"
//                   : "text-slate-600"
//               }`}
//             >
//               Yearly (Save ~17%)
//             </button>
//           </div>

//           <button
//             type="button"
//             onClick={openCreateModal}
//             className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
//           >
//             <Plus size={16} />
//             Create Plan
//           </button>
//         </div>
//       </div>

//       {/* Plan Cards */}
//       <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
//         {plans.map((plan) => {
//           const stat = subscriberStats[plan.id] || { count: 0, mrr: 0 };
//           const price =
//             billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

//           return (
//             <div
//               key={plan.id}
//               className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 transition ${
//                 plan.popular
//                   ? "border-indigo-500 ring-1 ring-indigo-500/20"
//                   : "border-slate-200"
//               } ${!plan.active ? "opacity-65" : ""}`}
//             >
//               <div>
//                 <div className="flex items-start justify-between gap-2">
//                   <div>
//                     <div className="flex items-center gap-2">
//                       <h3 className="text-lg font-bold text-slate-900">
//                         {plan.name}
//                       </h3>
//                       {plan.popular && (
//                         <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
//                           <Sparkles size={11} /> Popular
//                         </span>
//                       )}
//                     </div>
//                     <p className="mt-1 text-xs text-slate-500">{plan.tagline}</p>
//                   </div>

//                   <button
//                     type="button"
//                     onClick={() => openEditModal(plan)}
//                     className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
//                     title="Edit plan"
//                   >
//                     <Edit3 size={16} />
//                   </button>
//                 </div>

//                 <div className="mt-5 flex items-baseline gap-1.5">
//                   <span className="text-3xl font-extrabold text-slate-900">
//                     {formatINR(price)}
//                   </span>
//                   <span className="text-xs font-medium text-slate-500">
//                     /{billingCycle === "yearly" ? "year" : "month"}
//                   </span>
//                 </div>

//                 <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
//                   <div>
//                     <p className="text-slate-400">Max PGs</p>
//                     <p className="mt-0.5 font-bold text-slate-800">{plan.maxPgs}</p>
//                   </div>
//                   <div>
//                     <p className="text-slate-400">Max Beds</p>
//                     <p className="mt-0.5 font-bold text-slate-800">{plan.maxBeds}</p>
//                   </div>
//                   <div>
//                     <p className="text-slate-400">Fee</p>
//                     <p className="mt-0.5 font-bold text-slate-800">
//                       {plan.commissionPercent}%
//                     </p>
//                   </div>
//                 </div>

//                 <ul className="mt-5 space-y-2.5">
//                   {(plan.features || []).map((feat) => (
//                     <li
//                       key={feat}
//                       className="flex items-start gap-2.5 text-xs text-slate-600"
//                     >
//                       <Check
//                         size={15}
//                         className="mt-0.5 shrink-0 text-emerald-600"
//                       />
//                       <span>{feat}</span>
//                     </li>
//                   ))}
//                 </ul>
//               </div>

//               <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
//                 <div className="flex items-center gap-1.5 text-xs text-slate-600">
//                   <Users size={14} className="text-indigo-500" />
//                   <span className="font-semibold text-slate-900">
//                     {stat.count}
//                   </span>{" "}
//                   subscribers · {formatINR(stat.mrr)}/mo
//                 </div>

//                 <button
//                   type="button"
//                   onClick={() => togglePlanActive(plan.id)}
//                   className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
//                     plan.active
//                       ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
//                       : "bg-slate-100 text-slate-600 hover:bg-slate-200"
//                   }`}
//                 >
//                   {plan.active ? "Active" : "Archived"}
//                 </button>
//               </div>
//             </div>
//           );
//         })}
//       </div>

//       {/* Create / Edit Plan Modal */}
//       <Modal
//         open={modalOpen}
//         onClose={() => setModalOpen(false)}
//         title={form.id ? "Edit Subscription Plan" : "Create Subscription Plan"}
//         subtitle="Changes apply immediately to new subscriptions"
//       >
//         <form onSubmit={handleSubmit} className="space-y-4">
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Plan Name *
//               </label>
//               <input
//                 type="text"
//                 required
//                 value={form.name}
//                 onChange={(e) => setForm({ ...form, name: e.target.value })}
//                 placeholder="e.g. Scale Plus"
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Platform Commission (%)
//               </label>
//               <input
//                 type="number"
//                 step="0.25"
//                 min={0}
//                 value={form.commissionPercent}
//                 onChange={(e) =>
//                   setForm({ ...form, commissionPercent: e.target.value })
//                 }
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div className="sm:col-span-2">
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Tagline
//               </label>
//               <input
//                 type="text"
//                 value={form.tagline}
//                 onChange={(e) => setForm({ ...form, tagline: e.target.value })}
//                 placeholder="Short summary for PG owners"
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Monthly Price (₹)
//               </label>
//               <input
//                 type="number"
//                 min={0}
//                 value={form.monthlyPrice}
//                 onChange={(e) =>
//                   setForm({ ...form, monthlyPrice: e.target.value })
//                 }
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Yearly Price (₹)
//               </label>
//               <input
//                 type="number"
//                 min={0}
//                 value={form.yearlyPrice}
//                 onChange={(e) =>
//                   setForm({ ...form, yearlyPrice: e.target.value })
//                 }
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Max PG Buildings
//               </label>
//               <input
//                 type="number"
//                 min={1}
//                 value={form.maxPgs}
//                 onChange={(e) => setForm({ ...form, maxPgs: e.target.value })}
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>

//             <div>
//               <label className="mb-1 block text-xs font-semibold text-slate-700">
//                 Max Beds Quota
//               </label>
//               <input
//                 type="number"
//                 min={1}
//                 value={form.maxBeds}
//                 onChange={(e) => setForm({ ...form, maxBeds: e.target.value })}
//                 className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//               />
//             </div>
//           </div>

//           <div>
//             <label className="mb-1 block text-xs font-semibold text-slate-700">
//               Included Features (one per line)
//             </label>
//             <textarea
//               rows={4}
//               value={form.featuresText}
//               onChange={(e) =>
//                 setForm({ ...form, featuresText: e.target.value })
//               }
//               className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
//             />
//           </div>

//           <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
//             <input
//               type="checkbox"
//               checked={form.popular}
//               onChange={(e) => setForm({ ...form, popular: e.target.checked })}
//               className="h-4 w-4 rounded border-slate-300 text-indigo-600"
//             />
//             Highlight as &ldquo;Popular&rdquo; recommended tier
//           </label>

//           <div className="flex justify-end gap-2 pt-2">
//             <button
//               type="button"
//               onClick={() => setModalOpen(false)}
//               className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
//             >
//               Cancel
//             </button>
//             <button
//               type="submit"
//               className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
//             >
//               Save Plan
//             </button>
//           </div>
//         </form>
//       </Modal>
//     </div>
//   );
// };

// export default Plans;
