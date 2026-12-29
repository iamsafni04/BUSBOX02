// Share only fresh, valid GPS fixes for the conductor's active bus trip.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest, loadCurrentTrip } from "./dashboardService";

/** Convert browser compass bearings to the signed degrees used by trip_locations. */
export function locationFix(position: GeolocationPosition) {
  const { latitude, longitude, heading, accuracy } = position.coords;
  const age = Date.now() - position.timestamp;
  if (![latitude, longitude, accuracy, age].every(Number.isFinite) || Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180 || accuracy < 0 || age > 30000 || age < -5000) return null;
  const headingDeg = heading === null || !Number.isFinite(heading) || heading < 0 || heading >= 360
    ? null : heading > 180 ? heading - 360 : heading;
  return { latitude, longitude, headingDeg, recordedAt: new Date(position.timestamp).toISOString() };
}

/** Recheck assignment before each upload. The API must also check it at write time. */
export async function shareFix(session: ConductorSession, assignment: { tripNumber: string; busRegistration: string }, position: GeolocationPosition, signal: AbortSignal) {
  const { tripNumber, busRegistration } = assignment;
  const trip = await loadCurrentTrip(session.token, session.id, signal);
  if (!trip || trip.status !== "ON_ROUTE" || trip.tripNumber !== tripNumber ||
      trip.busRegistration !== busRegistration) return "ended";
  const fix = locationFix(position);
  if (!fix) return "stale";
  const receipt = await conductorRequest(session.token, "/v1/me/trips/current/location", signal,
    { tripNumber, ...fix }, crypto.randomUUID());
  if (receipt.tripNumber !== tripNumber || receipt.conductorId !== session.id ||
      Date.parse(receipt.recordedAt) !== position.timestamp || receipt.saved !== true) {
    throw new Error("Location not acknowledged");
  }
  return "saved";
}
