// Builds the assigned bus inventory from its initial load and confirmed parcel receipts.
import { getConfirmedCustomerPickups, type PickupReceipt } from "./customerParcelService";
import type { getHubBatch } from "./hubBatchService";

export interface OnboardParcel {
  reference: string;
  description: string;
  dropLocation: string;
  receivedAt: string;
  valueLkr: number;
  status: "IN_TRANSIT" | "PICKED_UP_ROADSIDE";
  customerReceiver?: { name: string; phone: string };
}

// Live inventory comes strictly from the shared API; keep initial fallback load empty.
const initialLoad: Omit<OnboardParcel, "status">[] = [];

/** Returns the inventory newest first, with each parcel reference represented once. */
export function getOnboardParcels(
  pickups: PickupReceipt[],
  receivedFromHub: ReturnType<typeof getHubBatch>["received"],
): OnboardParcel[] {
  const inventory = new Map<string, OnboardParcel>();
  for (const parcel of initialLoad) {
    inventory.set(parcel.reference, { ...parcel, status: "IN_TRANSIT" });
  }
  for (const parcel of receivedFromHub) {
    if (parcel.status === "IN_TRANSIT" && parcel.receivedAt) {
      inventory.set(parcel.reference, { ...parcel, status: "IN_TRANSIT", receivedAt: parcel.receivedAt });
    }
  }
  for (const parcel of getConfirmedCustomerPickups(pickups)) {
    inventory.set(parcel.reference, {
      ...parcel,
      customerReceiver: parcel.roadsideDelivery ? { name: parcel.receiverName, phone: parcel.receiverPhone } : undefined,
    });
  }
  return [...inventory.values()].sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
}
