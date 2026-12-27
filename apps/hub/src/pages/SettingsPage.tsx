// Hub and operator settings page displaying the signed-in operator's live profile and assigned hub.
import { useEffect, useState } from "react";
import { Bell, Lock, Printer, Settings } from "lucide-react";
import type { HubUser } from "../services/hubApi";

export function SettingsPage({ user }: { user?: HubUser | null }) {
  const [operatorName, setOperatorName] = useState(user?.name ?? "Hub Operator");
  const [labelSize, setLabelSize] = useState("100mm × 100mm (Thermal)");
  const [incomingAlerts, setIncomingAlerts] = useState(true);
  const [handoverAlerts, setHandoverAlerts] = useState(true);
  const [exceptionAlerts, setExceptionAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  // Sync the displayed operator name whenever the signed-in Hub user changes.
  useEffect(() => {
    if (user?.name) setOperatorName(user.name);
  }, [user?.name]);

  const assignedHubLabel = user ? `${user.hubName} (${user.hubCode})` : "—";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      {/* Hub & Printer Preferences */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Hub &amp; Operator Settings</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#374151]">Operator Name</label>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151]">Assigned Hub</label>
            <input
              type="text"
              readOnly
              value={assignedHubLabel}
              className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#6B7280]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#374151]">
              <Printer className="h-3.5 w-3.5 text-[#6B7280]" />
              <span>QR Label Print Format</span>
            </label>
            <select
              value={labelSize}
              onChange={(e) => setLabelSize(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
            >
              <option>100mm × 100mm (Thermal)</option>
              <option>A4 (4 Labels per Sheet)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Notification Preferences</h2>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F9FAFB] px-4 py-3">
            <span className="font-medium text-[#111827]">Incoming bus arrival alerts</span>
            <input type="checkbox" checked={incomingAlerts} onChange={(e) => setIncomingAlerts(e.target.checked)} className="h-4 w-4 accent-[#DC2626]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F9FAFB] px-4 py-3">
            <span className="font-medium text-[#111827]">Conductor QR handover confirmations</span>
            <input type="checkbox" checked={handoverAlerts} onChange={(e) => setHandoverAlerts(e.target.checked)} className="h-4 w-4 accent-[#DC2626]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F9FAFB] px-4 py-3">
            <span className="font-medium text-[#111827]">Handover exception &amp; complaint alerts</span>
            <input type="checkbox" checked={exceptionAlerts} onChange={(e) => setExceptionAlerts(e.target.checked)} className="h-4 w-4 accent-[#DC2626]" />
          </label>
        </div>
      </div>

      {/* Security */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Security</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input type="password" placeholder="Current password" className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none" />
          <input type="password" placeholder="New password" className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        {saved ? (
          <span className="text-sm font-semibold text-[#059669]">Settings saved!</span>
        ) : (
          <span />
        )}
        <button
          type="submit"
          className="rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
        >
          Save Settings
        </button>
      </div>
    </form>
  );
}
