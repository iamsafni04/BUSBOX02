// Keep profile, complaints and bell state scoped to one verified conductor.
import type { ConductorPreferences, ConductorProfile } from "./conductorAccountService";
import { complaintTypes, type ComplaintDetails, type ComplaintReport, type ConductorNotification } from "./conductorSupportService";
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";

export interface Center {
  profile: ConductorProfile;
  preferences: ConductorPreferences;
  complaints: ComplaintReport[];
  notifications: ConductorNotification[];
}

export type Change =
  | { action: "PROFILE"; profile: ConductorProfile }
  | { action: "PREFERENCES"; preferences: ConductorPreferences }
  | { action: "READ"; ids: string[] }
  | { action: "COMPLAINT"; complaint: ComplaintDetails };

/** Only accept valid dates and unique IDs for inbox and complaint records. */
function checkRows(rows: unknown, id: string): asserts rows is Record<string, unknown>[] {
  if (!Array.isArray(rows)) throw new Error("Invalid list");
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.conductorId !== id || typeof row.id !== "string" || !row.id.trim() || seen.has(row.id) ||
        typeof row.occurredAt !== "string" || !Number.isFinite(Date.parse(row.occurredAt))) throw new Error("Invalid record");
    seen.add(row.id);
  }
}

/** Validate the account snapshot and construct links locally, never from server URLs. */
export async function requestCenter(session: ConductorSession, signal: AbortSignal, change?: Change, key?: string): Promise<Center> {
  const data = await conductorRequest(session.token, "/v1/me/support", signal, change, key);
  const { profile, preferences, complaints, notifications } = data;
  if (data.conductorId !== session.id || typeof profile.displayName !== "string" || !profile.displayName.trim() ||
      typeof profile.phone !== "string" || ![preferences.tripUpdates, preferences.parcelHandovers,
        preferences.complaintUpdates].every(value => typeof value === "boolean")) throw new Error("Invalid account");
  checkRows(complaints, session.id);
  checkRows(notifications, session.id);
  for (const row of complaints) {
    if (!complaintTypes.some(type => type === row.type) || !["Submitted", "In review", "Resolved"].includes(String(row.status)) ||
        typeof row.reference !== "string" || typeof row.stop !== "string" || typeof row.description !== "string" ||
        typeof row.submittedAt !== "string" || !Number.isFinite(Date.parse(row.submittedAt))) throw new Error("Invalid complaint");
  }
  const links = { stop: "/trip/stops", complaint: "/complaints", hub: "/receive/hub", delivery: "/onboard", breakdown: "/breakdown" };
  const alerts = notifications.map(row => {
    if (typeof row.kind !== "string" || !Object.prototype.hasOwnProperty.call(links, row.kind) ||
        typeof row.title !== "string" || typeof row.detail !== "string" || typeof row.unread !== "boolean") throw new Error("Invalid alert");
    return { ...row, to: links[row.kind as keyof typeof links] } as ConductorNotification;
  });
  if (change && (!key || data.requestId !== key)) throw new Error("Missing receipt");
  if (change?.action === "READ" && change.ids.some(id => !alerts.some(n => n.id === id && !n.unread))) throw new Error("Unread");
  if (change?.action === "COMPLAINT" && !complaints.some(row => row.id === data.complaintId &&
      row.description === change.complaint.description && row.reference === change.complaint.reference &&
      row.type === change.complaint.type && row.stop === change.complaint.stop)) throw new Error("Complaint not confirmed");
  if (change?.action === "PROFILE" && (profile.displayName !== change.profile.displayName || profile.phone !== change.profile.phone)) throw new Error("Profile not confirmed");
  if (change?.action === "PREFERENCES" && Object.entries(change.preferences).some(([k,v]) => preferences[k] !== v)) throw new Error("Preferences not confirmed");
  return { profile: { displayName: profile.displayName.trim(), phone: profile.phone },
    preferences: { tripUpdates: preferences.tripUpdates, parcelHandovers: preferences.parcelHandovers, complaintUpdates: preferences.complaintUpdates },
    notifications: alerts.sort((a,b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)),
    complaints: (complaints as unknown as ComplaintReport[]).sort((a,b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt)) };
}

/** In-memory examples for the development-only screen. No Auth or storage writes. */
export function sampleCenter(): Center {
  const occurredAt = "2026-12-28T09:00:00Z";
  return { profile: { displayName: "Sample Conductor", phone: "" },
    preferences: { tripUpdates: true, parcelHandovers: true, complaintUpdates: true },
    complaints: [{ id: "CP-001", type: "Parcel damaged", reference: "BBX-2026-1043", stop: "Dambulla",
      occurredAt, submittedAt: occurredAt, description: "Outer wrapping torn at handover.", status: "In review", attachmentName: "" }],
    notifications: [
      { id: "1", kind: "complaint", title: "Complaint under review", detail: "CP-001 · Dambulla", occurredAt, unread: true, to: "/preview/support/complaints" },
      { id: "2", kind: "stop", title: "Trip assigned", detail: "Colombo to Batticaloa", occurredAt, unread: true, to: "/preview/support/notifications" },
    ] };
}

/** Apply only to the isolated sample page. */
export function updateSample(data: Center, change: Change): Center {
  switch (change.action) {
    case "PROFILE": return { ...data, profile: change.profile };
    case "PREFERENCES": return { ...data, preferences: change.preferences };
    case "READ": return { ...data, notifications: data.notifications.map(n => change.ids.includes(n.id) ? { ...n, unread: false } : n) };
    case "COMPLAINT": {
      const id = "CP-" + String(data.complaints.length + 1).padStart(3, "0");
      const now = new Date().toISOString();
      return { ...data, complaints: [{ ...change.complaint, id, status: "Submitted", submittedAt: now }, ...data.complaints],
        notifications: [{ id, kind: "complaint", title: "Complaint submitted", detail: id, occurredAt: now,
          unread: true, to: "/preview/support/complaints#" + id }, ...data.notifications] };
    }
  }
}
