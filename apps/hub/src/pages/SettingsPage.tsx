// Hub and operator settings page displaying the signed-in operator's live profile and password update.
import { useEffect, useState } from "react";
import { Bell, Lock, Printer, Settings } from "lucide-react";
import { hubApi, type HubUser } from "../services/hubApi";

export function SettingsPage({ user }: { user?: HubUser | null }) {
  const [operatorName, setOperatorName] = useState(user?.name ?? "Hub Operator");
  const [labelSize, setLabelSize] = useState("100mm × 100mm (Thermal)");
  const [incomingAlerts, setIncomingAlerts] = useState(true);
  const [handoverAlerts, setHandoverAlerts] = useState(true);
  const [exceptionAlerts, setExceptionAlerts] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Sync the displayed operator name whenever the signed-in Hub user changes.
  useEffect(() => {
    if (user?.name) setOperatorName(user.name);
  }, [user?.name]);

  const assignedHubLabel = user ? `${user.hubName} (${user.hubCode})` : "—";

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (!currentPassword || !newPassword) {
      setPwMessage({ type: "error", text: "Please enter both current and new passwords." });
      return;
    }
    setPwLoading(true);
    try {
      await hubApi.updatePassword(newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPwMessage({ type: "success", text: "Password updated successfully." });
    } catch (err) {
      setPwMessage({ type: "error", text: err instanceof Error ? err.message : "Failed to update password." });
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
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
      <form onSubmit={handlePasswordUpdate} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Security</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
          />
        </div>
        {pwMessage && (
          <p className={`mt-3 text-xs font-semibold ${pwMessage.type === "success" ? "text-[#059669]" : "text-[#B91C1C]"}`}>
            {pwMessage.text}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-[#6B7280]">
            Print &amp; alert preferences are session-only (persistence coming soon).
          </span>
          <button
            type="submit"
            disabled={pwLoading}
            className="rounded-xl bg-[#DC2626] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {pwLoading ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
