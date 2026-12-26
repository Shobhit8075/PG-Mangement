import { useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { useAdmin } from "../context/adminStore";

const GeneralSettingsForm = ({ initialSettings, onSave }) => {
  const [form, setForm] = useState({
    platformName: initialSettings.platformName || "",
    supportEmail: initialSettings.supportEmail || "",
    supportPhone: initialSettings.supportPhone || "",
    companyAddress: initialSettings.companyAddress || "",
    maintenanceMode: Boolean(initialSettings.maintenanceMode),
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        platformName: form.platformName.trim(),
        supportEmail: form.supportEmail.trim(),
        supportPhone: form.supportPhone.trim(),
        companyAddress: form.companyAddress.trim(),
        maintenanceMode: Boolean(form.maintenanceMode),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Platform Branding & Contact
          </h3>
          <p className="text-xs text-slate-500">
            Appears on super admin header, owner portals, and billing invoices
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-platform-name"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Platform Name
            </label>
            <input
              id="settings-platform-name"
              type="text"
              value={form.platformName}
              onChange={(e) =>
                setForm({ ...form, platformName: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="settings-support-email"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Support Email
            </label>
            <input
              id="settings-support-email"
              type="email"
              value={form.supportEmail}
              onChange={(e) =>
                setForm({ ...form, supportEmail: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="settings-support-phone"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Support Phone
            </label>
            <input
              id="settings-support-phone"
              type="text"
              value={form.supportPhone}
              onChange={(e) =>
                setForm({ ...form, supportPhone: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="settings-company-address"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Registered Address
            </label>
            <input
              id="settings-company-address"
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
          <label className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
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
              className="h-4 w-4 shrink-0 rounded text-rose-600"
            />
          </label>
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </form>
  );
};

const Setting = () => {
  const { settings, saveSettings } = useAdmin();
  const settingsKey = `${settings.platformName}|${settings.supportEmail}|${settings.supportPhone}|${settings.companyAddress}|${settings.maintenanceMode}`;

  return (
    <div className="space-y-6">
      <GeneralSettingsForm
        key={settingsKey}
        initialSettings={settings}
        onSave={saveSettings}
      />
    </div>
  );
};

export default Setting;
