// Hub and operator settings page displaying the signed-in operator's live profile and assigned hub.
import { useEffect, useState } from "react";
import { Bell, Lock, Printer, Settings } from "lucide-react";
import { hubApi, type HubUser } from "../services/hubApi";

// Loads and saves the signed-in operator's profile and preferences.
export function SettingsPage({ user }: { user?: HubUser | null }) {
  // Keep the form values and feedback for profile, print, alerts, and password.
  const [operatorName, setOperatorName] = useState(user?.name ?? "Hub Operator");
  const [labelSize, setLabelSize] = useState("100mm × 100mm (Thermal)");
  const [incomingAlerts, setIncomingAlerts] = useState(true);
  const [handoverAlerts, setHandoverAlerts] = useState(true);
  const [exceptionAlerts, setExceptionAlerts] = useState(true);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoadingPreferences, setIsLoadingPreferences] = useState(true);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);
  const [preferencesSuccess, setPreferencesSuccess] = useState(false);

  // Sync the displayed operator name whenever the signed-in Hub user changes.
  useEffect(() => {
    if (user?.name) setOperatorName(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (!user) {
      setIsLoadingPreferences(false);
      return;
    }

    let active = true;
    hubApi
      .getOperatorPreferences(user.id)
      .then((preferences) => {
        if (!active) return;
        setLabelSize(preferences.labelSize);
        setIncomingAlerts(preferences.incomingAlerts);
        setHandoverAlerts(preferences.handoverAlerts);
        setExceptionAlerts(preferences.exceptionAlerts);
      })
      .catch((error: unknown) => {
        if (active) {
          setPreferencesError(
            error instanceof Error ? error.message : "Unable to load Hub preferences."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingPreferences(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const assignedHubLabel = user ? `${user.hubName} (${user.hubCode})` : "—";

  const handleProfileSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);
    if (!user) {
      setProfileError("A signed-in operator is required.");
      return;
    }

    setIsSavingProfile(true);
    try {
      await hubApi.updateOperatorName(user.id, operatorName);
      setProfileSuccess(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to save the operator name.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePreferencesSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPreferencesError(null);
    setPreferencesSuccess(false);
    if (!user) {
      setPreferencesError("A signed-in operator is required.");
      return;
    }

    setIsSavingPreferences(true);
    try {
      await hubApi.saveOperatorPreferences(user.id, {
        labelSize,
        incomingAlerts,
        handoverAlerts,
        exceptionAlerts,
      });
      setPreferencesSuccess(true);
    } catch (error) {
      setPreferencesError(error instanceof Error ? error.message : "Unable to save Hub preferences.");
    } finally {
      setIsSavingPreferences(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.trim().length < 8) {
      setPasswordError("The new password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The password confirmation does not match.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await hubApi.updatePassword(newPassword);
      setPasswordSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Unable to update the password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Hub & Printer Preferences */}
      <form onSubmit={handleProfileSave} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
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
        </div>
        {profileError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[#B91C1C]">
            {profileError}
          </p>
        )}
        {profileSuccess && (
          <p aria-live="polite" className="mt-3 text-sm font-semibold text-[#059669]">
            Operator name saved successfully.
          </p>
        )}
        <button
          type="submit"
          disabled={isSavingProfile}
          className="mt-4 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingProfile ? "Saving..." : "Save Operator Name"}
        </button>
      </form>

      {/* Notification Preferences */}
      <form onSubmit={handlePreferencesSave} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Hub Preferences</h2>
        </div>

        <label className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#374151]">
          <Printer className="h-3.5 w-3.5 text-[#6B7280]" />
          <span>QR Label Print Format</span>
        </label>
        <select
          value={labelSize}
          disabled={isLoadingPreferences || isSavingPreferences}
          onChange={(e) => setLabelSize(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none disabled:opacity-60"
        >
          <option>100mm × 100mm (Thermal)</option>
          <option>A4 (4 Labels per Sheet)</option>
        </select>

        <h3 className="mt-5 text-sm font-bold text-[#111827]">Notification Preferences</h3>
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
        {preferencesError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[#B91C1C]">
            {preferencesError}
          </p>
        )}
        {preferencesSuccess && (
          <p aria-live="polite" className="mt-3 text-sm font-semibold text-[#059669]">
            Hub preferences saved successfully.
          </p>
        )}
        <button
          type="submit"
          disabled={isLoadingPreferences || isSavingPreferences}
          className="mt-4 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingPreferences ? "Saving..." : "Save Hub Preferences"}
        </button>
      </form>

      {/* Security */}
      <form onSubmit={handlePasswordUpdate} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#DC2626]" />
          <h2 className="text-base font-bold text-[#111827]">Security</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password"
            className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
          />
        </div>
        {passwordError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[#B91C1C]">
            {passwordError}
          </p>
        )}
        {passwordSuccess && (
          <p aria-live="polite" className="mt-3 text-sm font-semibold text-[#059669]">
            Password updated successfully.
          </p>
        )}
        <button
          type="submit"
          disabled={isUpdatingPassword}
          className="mt-4 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUpdatingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>

    </div>
  );
}
