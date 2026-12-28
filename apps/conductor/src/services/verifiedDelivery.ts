// Keep receiver verification separate from the generic, unverified handling-events route.
import type { ConductorSession } from "./conductorAuth";
import { conductorRequest } from "./dashboardService";

/** Reject incomplete proof or assignment details before offering delivery. */
function required(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing delivery detail");
  return value.trim();
}

/** The server resolves the signed bill or booking and checks current roadside custody. */
export async function reviewDelivery(session: ConductorSession, input: string, scan: boolean, signal: AbortSignal) {
  const reference = required(input);
  const row = await conductorRequest(session.token, "/v1/me/deliveries/lookup", signal,
    scan ? { qrToken: reference } : { reference: reference.toUpperCase() });
  if (row.eligible !== true) return null;
  if (row.conductorId !== session.id || row.deliveryMethod !== "ROADSIDE" ||
      !["IN_TRANSIT", "PICKED_UP_ROADSIDE"].includes(row.status) ||
      !Number.isSafeInteger(row.version) || row.version < 0 ||
      (!scan && required(row.reference).toUpperCase() !== reference.toUpperCase())) {
    throw new Error("Unverified assignment");
  }
  return {
    parcelId: required(row.parcelId), tripId: required(row.tripId), legId: required(row.legId),
    reference: required(row.reference), receiver: required(row.receiverName),
    phone: required(row.maskedPhone), stop: required(row.dropLocation),
    expectedVersion: row.version, challengeId: required(row.challengeId), key: crypto.randomUUID(),
  };
}

export type DeliveryReview = NonNullable<Awaited<ReturnType<typeof reviewDelivery>>>;

/** Only a matching receipt from the atomic OTP-and-delivery operation proves success. */
export async function confirmDelivery(session: ConductorSession, review: DeliveryReview, otp: string, signal: AbortSignal) {
  if (!/^\d{6}$/.test(otp)) throw new Error("Invalid code format");
  const { parcelId, tripId, legId, expectedVersion, challengeId, key } = review;
  const receipt = await conductorRequest(session.token, "/v1/me/deliveries/confirm", signal,
    { parcelId, tripId, legId, expectedVersion, challengeId, otp }, key);
  if (receipt.status === "REJECTED" && receipt.reason === "INVALID_OTP") return false;
  if (receipt.status !== "DELIVERED" || receipt.parcelId !== parcelId || receipt.tripId !== tripId ||
      receipt.legId !== legId || receipt.challengeId !== challengeId || receipt.conductorId !== session.id ||
      !Number.isSafeInteger(receipt.version) || receipt.version <= expectedVersion) {
    throw new Error("Unconfirmed delivery");
  }
  required(receipt.eventId);
  required(receipt.verificationId);
  return true;
}
