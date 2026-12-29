// Read one complete onboard inventory so capacity and value reflect the same trip snapshot.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";
import type { OnboardParcel } from "./onboardParcelService";

/** Do not substitute demo fields for incomplete live records. */
function required(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Incomplete inventory");
  return value.trim();
}

/** Validate ownership and custody before calculating totals in integer minor units. */
export async function loadOnboard(session: ConductorSession, signal: AbortSignal) {
  const { manifest } = await conductorRequest(session.token, "/v1/me/trips/current/onboard", signal);
  if (manifest === null) return null;
  const tripId = required(manifest.tripId);
  const capacity = manifest.parcelCapacity;
  if (manifest.conductorId !== session.id || !Array.isArray(manifest.parcels) ||
      !Number.isSafeInteger(capacity) || capacity < 1 || manifest.parcels.length > capacity) {
    throw new Error("Invalid assignment or capacity");
  }
  const seen = new Set<string>();
  let total = 0;
  const parcels = (manifest.parcels as Record<string, unknown>[]).map((row): OnboardParcel => {
    const reference = required(row.reference);
    const receivedAt = required(row.receivedAt);
    const { status, valueMinor } = row;
    if (row.tripId !== tripId || seen.has(reference) || !Number.isFinite(Date.parse(receivedAt)) ||
        (status !== "IN_TRANSIT" && status !== "PICKED_UP_ROADSIDE") ||
        typeof valueMinor !== "number" || !Number.isSafeInteger(valueMinor) || valueMinor < 0) {
      throw new Error("Invalid onboard parcel");
    }
    seen.add(reference);
    total += valueMinor;
    if (!Number.isSafeInteger(total)) throw new Error("Invalid inventory total");
    return { reference, receivedAt, status, valueLkr: valueMinor / 100,
      description: required(row.description), dropLocation: required(row.dropLocation) };
  });
  parcels.sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
  return { tripId, parcels, trip: { parcelCapacity: capacity, parcelsOnBoard: parcels.length,
    parcelSpacesLeft: capacity - parcels.length, totalParcelValueLkr: total / 100 } };
}
