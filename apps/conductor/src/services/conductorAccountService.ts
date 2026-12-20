// Keeps demo profile details and notification preferences for the current browser tab.
import type { ConductorNotification } from "./conductorSupportService";

export interface ConductorProfile {
  displayName: string;
  phone: string;
}

export interface ConductorPreferences {
  tripUpdates: boolean;
  parcelHandovers: boolean;
  complaintUpdates: boolean;
}

interface ConductorAccount {
  profile: ConductorProfile;
  preferences: ConductorPreferences;
}

const STORAGE_KEY = "busbox.conductor.account";
export const DEMO_ACCOUNT_EMAIL = "conductor@example.invalid";
export const DEMO_MISSING_DELIVERY_COUNT = 2;

const defaultAccount: ConductorAccount = {
  profile: { displayName: "Hamza", phone: "" },
  preferences: { tripUpdates: true, parcelHandovers: true, complaintUpdates: false },
};

/** Restores local account details and falls back to the defaults if storage is unavailable. */
export function loadConductorAccount(): ConductorAccount {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<ConductorAccount> | null;
    if (!saved) return defaultAccount;
    const { profile, preferences } = saved;
    return {
      profile: typeof profile?.displayName === "string" && profile.displayName.trim() && typeof profile.phone === "string"
        ? { displayName: profile.displayName.trim(), phone: profile.phone }
        : defaultAccount.profile,
      preferences: {
        tripUpdates: typeof preferences?.tripUpdates === "boolean" ? preferences.tripUpdates : defaultAccount.preferences.tripUpdates,
        parcelHandovers: typeof preferences?.parcelHandovers === "boolean" ? preferences.parcelHandovers : defaultAccount.preferences.parcelHandovers,
        complaintUpdates: typeof preferences?.complaintUpdates === "boolean" ? preferences.complaintUpdates : defaultAccount.preferences.complaintUpdates,
      },
    };
  } catch {
    return defaultAccount;
  }
}

/** Saves display details and preferences locally for the current demo session. */
export function saveConductorAccount(account: ConductorAccount) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(account));
  } catch {
    // In-memory changes still work if browser storage is blocked.
  }
}

/** Determines whether an unread item should light the notification bell. */
export function showsBellAlert(notification: ConductorNotification, preferences: ConductorPreferences) {
  if (!notification.unread) return false;
  if (notification.kind === "complaint") return preferences.complaintUpdates;
  if (notification.kind === "stop" || notification.kind === "breakdown") return preferences.tripUpdates;
  return preferences.parcelHandovers;
}
