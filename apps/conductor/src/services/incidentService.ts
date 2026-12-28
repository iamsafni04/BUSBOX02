// Report trip incidents without changing parcel custody or assigning replacement buses.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";

const path = "/v1/me/trips/current/incidents";
export const parcelIssues = ["Damaged", "Missing", "Delayed", "Other"] as const;
export interface IncidentDraft {
  tripNumber: string;
  kind: "BREAKDOWN" | "PARCEL";
  issue: string;
  location: string;
  details: string;
  reference?: string;
  tripId?: string;
}

/** Check the report belongs to the current user and trip before showing it. */
function readReport(row: Record<string, unknown>, session: ConductorSession, tripNumber: string) {
  const { id, kind, issue, location, reference, createdAt, resolvedAt } = row;
  if (row.conductorId !== session.id || row.tripNumber !== tripNumber ||
      typeof id !== "string" || !id.trim() || typeof issue !== "string" || !issue.trim() ||
      typeof location !== "string" || !location.trim() || (kind !== "BREAKDOWN" && kind !== "PARCEL") ||
      (kind === "PARCEL" ? typeof reference !== "string" || !reference.trim() : reference != null) ||
      typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt)) ||
      (resolvedAt !== null && (typeof resolvedAt !== "string" || !Number.isFinite(Date.parse(resolvedAt)) ||
        Date.parse(resolvedAt) < Date.parse(createdAt)))) throw new Error("Invalid incident");
  return { id, kind, issue, location, reference: typeof reference === "string" ? reference : undefined,
    createdAt, resolvedAt };
}

export type Incident = ReturnType<typeof readReport>;

/** Never treat an unavailable report history as an empty list. */
export async function loadIncidents(session: ConductorSession, tripNumber: string, signal: AbortSignal) {
  const data = await conductorRequest(session.token, path, signal);
  if (data.tripNumber !== tripNumber || !Array.isArray(data.reports)) throw new Error("Wrong trip");
  return (data.reports as Record<string, unknown>[]).map(row => readReport(row, session, tripNumber))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Only acknowledge a matching server receipt; reuse the request key for an unchanged retry. */
export async function submitIncident(session: ConductorSession, draft: IncidentDraft, key: string, signal: AbortSignal) {
  const response = await conductorRequest(session.token, path, signal, draft, key);
  const report = readReport(response.report, session, draft.tripNumber);
  if (report.kind !== draft.kind || report.reference !== draft.reference || report.issue !== draft.issue ||
      report.location !== draft.location) throw new Error("Unmatched incident");
  return report;
}
