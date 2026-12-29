// Validates roadside bookings and custody receipts from the shared conductor API.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";

/** Reject missing identifiers and incomplete review details. */
function required(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing pickup detail");
  return value.trim();
}

/** Keep scanned tokens out of URLs and only offer eligible, paid bookings. */
export async function lookupPickup(session: ConductorSession, value: string, scan: boolean, signal: AbortSignal) {
  const booking = value.trim().toUpperCase();
  const data = await conductorRequest(session.token, "/v1/me/pickups/lookup", signal,
    scan ? { qrToken: value.trim() } : { bookingNumber: booking });
  const bookingNumber = required(data.bookingNumber);
  // The shared lookup accepts either the customer booking number or the parcel ID.
  const lookupId = (scan ? booking.split("|")[0] : booking).trim();
  if (data.conductorId !== session.id || ![bookingNumber.toUpperCase(), required(data.parcelId).toUpperCase()].includes(lookupId)
    || !Number.isSafeInteger(data.version) || data.version < 0) throw new Error("Invalid booking");
  if (data.status !== "BOOKED" || data.paymentStatus !== "PAID" || data.eligible !== true
    || !Number.isSafeInteger(data.spacesLeft) || data.spacesLeft < 1) return null;
  return {
    bookingNumber, reference: bookingNumber, parcelId: required(data.parcelId),
    tripId: required(data.tripId), legId: required(data.legId), version: data.version,
    senderName: required(data.senderName), receiverName: required(data.receiverName),
    description: required(data.description), spacesLeft: data.spacesLeft,
    senderPhone: "", receiverPhone: "", note: "", key: crypto.randomUUID(),
  };
}

export type PickupReview = NonNullable<Awaited<ReturnType<typeof lookupPickup>>>;

/** The server must recheck eligibility and commit the custody change atomically. */
export async function recordPickup(session: ConductorSession, parcel: PickupReview, signal: AbortSignal) {
  const { parcelId, tripId, legId, version, key } = parcel;
  const receipt = await conductorRequest(session.token, "/v1/handling-events", signal,
    { action: "PICKUP", parcelId, tripId, legId, expectedVersion: version }, key);
  required(receipt.eventId);
  const receivedAt = required(receipt.receivedAt);
  if (receipt.parcelId !== parcelId || receipt.status !== "PICKED_UP_ROADSIDE"
    || !Number.isSafeInteger(receipt.version) || receipt.version <= version
    || !Number.isFinite(Date.parse(receivedAt))) throw new Error("Unverified receipt");
  return receivedAt;
}
