// Read the current hub's manifest without granting the conductor custody controls.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";

/** Reject incomplete records instead of filling them with sample data. */
function field(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing manifest field");
  return value.trim();
}

/** Only show transfers belonging to this conductor's assigned trip and hub. */
export async function loadHubReceive(session: ConductorSession, signal: AbortSignal) {
  const response = await conductorRequest(session.token, "/v1/me/trips/current/hub-receive", signal);
  const data = response.manifest;
  if (data === null) return null;
  if (data.conductorId !== session.id || !Array.isArray(data.parcels)) throw new Error("Invalid manifest");
  const tripId = field(data.tripId);
  const hubId = field(data.hubId);
  const references = new Set<string>();
  const stops = new Set<string>();
  const parcels = (data.parcels as Record<string, unknown>[]).map(row => {
    const reference = field(row.reference);
    if (references.has(reference) || row.tripId !== tripId || row.hubId !== hubId) {
      throw new Error("Duplicate or unrelated parcel");
    }
    references.add(reference);
    const dropLocation = field(row.dropLocation);
    stops.add(dropLocation);
    const received = row.status === "IN_TRANSIT";
    const receivedAt = received ? field(row.receivedAt) : undefined;
    if (receivedAt ? !Number.isFinite(Date.parse(receivedAt)) :
      row.receivedAt != null || !["AT_ORIGIN_HUB", "AT_TRANSFER_HUB"].includes(field(row.status))) {
      throw new Error("Invalid custody state");
    }
    return { reference, dropLocation, receivedAt, description: field(row.description),
      deliveryMethod: field(row.deliveryMethod), condition: row.condition == null ? undefined : field(row.condition) };
  });
  return {
    trip: { title: field(data.title), busRegistration: field(data.busRegistration), tripNumber: field(data.tripNumber) },
    batch: { hubName: field(data.hubName), conductor: session.name, via: data.via == null ? "" : field(data.via),
      dropStops: [...stops], waiting: parcels.filter(p => !p.receivedAt), received: parcels.filter(p => p.receivedAt) },
  };
}
