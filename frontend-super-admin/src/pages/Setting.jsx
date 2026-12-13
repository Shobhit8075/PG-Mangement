import { useState } from "react";
import { Save, RotateCcw, Shield, CreditCard, Bell, Building2 } from "lucide-react";
import { useAdmin } from "../context/adminStore";

const TABS = [
  { id: "general", label: "General", icon: Building2 },
  { id: "billing", label: "Billing & Tax", icon: CreditCard },
  { id: "notifications", label: "Alerts", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

const Setting = () => {
  const { settings, saveSettings, resetDemoData } = useAdmin();
  const [activeTab, setActiveTab] = useState("general");
  const [form, setForm] = useState(settings);

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings({
      ...form,
      gstRate: Number(form.gstRate) || 0,
      defaultTrialDays: Number(form.defaultTrialDays) || 0,
      defaultCommissionPercent: Number(form.defaultCommissionPercent) || 0,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        {activeTab === "general" && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Platform Branding & Contact
              </h3>
              <p className="text-xs text-slate-500">
                Appears on super admin header, owner portals, and tax invoices
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={form.platformName}
                  onChange={(e) =>
                    setForm({ ...form, platformName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Support Email
                </label>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) =>
                    setForm({ ...form, supportEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Support Phone
                </label>
                <input
                  type="text"
                  value={form.supportPhone}
                  onChange={(e) =>
                    setForm({ ...form, supportPhone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Registered Address
                </label>
                <input
                  type="text"
                  value={form.companyAddress}
                  onChange={(e) =>
                    setForm({ ...form, companyAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Auto-approve Verified Owner PGs
                  </p>
                  <p className="text-xs text-slate-500">
                    Skip manual review for new properties added by KYC-verified owners
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.autoApproveVerifiedOwners}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      autoApproveVerifiedOwners: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded text-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-rose-900">
                    Platform Maintenance Mode
                  </p>
                  <p className="text-xs text-rose-700">
                    Temporarily pause owner & tenant portals during scheduled upgrades
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.maintenanceMode}
                  onChange={(e) =>
                    setForm({ ...form, maintenanceMode: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-rose-600"
                />
              </label>
            </div>
          </div>
        )}

        {activeTab === "billing" && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Billing, GST & Payment Gateways
              </h3>
              <p className="text-xs text-slate-500">
                Configure tax rates, trial duration, and online payment processors
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  GST Rate (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={form.gstRate}
                  onChange={(e) =>
                    setForm({ ...form, gstRate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Default Trial (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.defaultTrialDays}
                  onChange={(e) =>
                    setForm({ ...form, defaultTrialDays: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Default Commission (%)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  value={form.defaultCommissionPercent}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      defaultCommissionPercent: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Razorpay Gateway Integration
                  </p>
                  <p className="text-xs text-slate-500">
                    Accept Cards, NetBanking, and UPI mandates from PG owners
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.razorpayEnabled}
                  onChange={(e) =>
                    setForm({ ...form, razorpayEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    UPI AutoPay Recurring Billing
                  </p>
                  <p className="text-xs text-slate-500">
                    Automatically charge monthly subscription renewals via UPI e-mandate
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.upiAutoPayEnabled}
                  onChange={(e) =>
                    setForm({ ...form, upiAutoPayEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-indigo-600"
                />
              </label>
            </div>
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Super Admin Notification Channels
              </h3>
              <p className="text-xs text-slate-500">
                Choose how critical platform events are delivered
              </p>
            </div>

            {[
              [
                "emailAlerts",
                "Email Alerts for KYC & Failed Payments",
                "Receive instant emails when new PG owners register or renewals fail",
              ],
              [
                "smsAlerts",
                "SMS Escalations",
                "Send SMS alerts for high-value payout disputes or downtime",
              ],
              [
                "weeklyDigest",
                "Weekly Executive Summary",
                "Every Monday morning revenue and occupancy report",
              ],
            ].map(([key, title, desc]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{title}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  className="h-4 w-4 rounded text-indigo-600"
                />
              </label>
            ))}
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Super Admin Account & Data Controls
              </h3>
              <p className="text-xs text-slate-500">
                Update platform display details and manage local demo state. Edit your account from My Profile.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Platform Admin Display Name
                </label>
                <input
                  type="text"
                  value={form.adminName}
                  onChange={(e) =>
                    setForm({ ...form, adminName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Admin Contact Email
                </label>
                <input
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) =>
                    setForm({ ...form, adminEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Enforce Two-Factor Authentication (2FA)
                </p>
                <p className="text-xs text-slate-500">
                  Require OTP verification for all Super Admin & Finance logins
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.twoFactorEnabled}
                onChange={(e) =>
                  setForm({ ...form, twoFactorEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded text-indigo-600"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Reset Local Demo Dataset
                </p>
                <p className="text-xs text-slate-500">
                  Restore initial owners, PG buildings, plans, and payments
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw size={14} /> Reset Demo Data
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Save size={16} /> Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export default Setting;
