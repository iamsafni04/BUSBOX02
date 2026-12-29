// Exercise the same read-only clients as the signed-in portal without exposing records.
import type { ConductorSession } from "./conductorAuth";
import { loadCurrentTrip } from "./dashboardService";
import { loadOnboard } from "./onboardManifest";
import { loadHubHandover } from "./hubHandoverService";
import { loadDelivered } from "./deliveryHistoryService";
import { loadIncidents } from "./incidentService";
import { loadStatement } from "./revenueStatement";
import { requestCenter } from "./supportCenter";

/** Keep account checks available even before Bus Management assigns a trip. */
export async function checkLiveReads(session: ConductorSession, signal: AbortSignal) {
  const results: string[] = [];
  async function check<T>(label: string, read: () => Promise<T>) {
    signal.throwIfAborted();
    try {
      const data = await read();
      results.push(label + (data == null ? ": no current data" : ": passed"));
      return data;
    } catch {
      signal.throwIfAborted();
      results.push(label + ": failed");
    }
  }
  const trip = await check("Trip and stops", () => loadCurrentTrip(session.token, session.id, signal));
  await check("Revenue", () => loadStatement(session.token, session.id, signal));
  await check("Profile, complaints and notifications", () => requestCenter(session, signal));
  if (!trip) return [...results, "Trip-specific checks skipped: no verified assignment"];
  await check("Onboard parcels", () => loadOnboard(session, signal));
  await check("Hub receipt", () => loadHubHandover(session, signal, "receive"));
  await check("Hub dispatch", () => loadHubHandover(session, signal, "dispatch"));
  await check("Delivery history", () => loadDelivered(session, signal));
  await check("Incidents", () => loadIncidents(session, trip.tripNumber, signal));
  return results;
}
