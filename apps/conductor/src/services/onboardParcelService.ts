// Builds the assigned bus inventory from its initial load and confirmed parcel receipts.
import type { ParcelStatus } from "@busbox/database";
import { getConfirmedCustomerPickups, type PickupReceipt } from "./customerParcelService";
import type { getHubBatch } from "./hubBatchService";

export interface OnboardParcel {
  reference: string;
  description: string;
  dropLocation: string;
  receivedAt: string;
  valueLkr: number;
  status: Extract<ParcelStatus, "IN_TRANSIT" | "PICKED_UP_ROADSIDE">;
  customerReceiver?: { name: string; phone: string };
}

// The first parcel received from the hub is supplied by the batch itself.
const initialLoad: Omit<OnboardParcel, "status">[] = [
  { reference: "BB-2026-8431", description: "Promotional materials", dropLocation: "Batticaloa Transfer Hub", receivedAt: "2026-12-15T11:05:00+05:30", valueLkr: 1200 },
  { reference: "BB-2026-8430", description: "Replacement fittings", dropLocation: "Dambulla", receivedAt: "2026-12-15T08:40:00+05:30", valueLkr: 1700 },
  { reference: "BB-2026-8426", description: "Office supplies", dropLocation: "Dambulla", receivedAt: "2026-12-15T08:20:00+05:30", valueLkr: 1250 },
  { reference: "BB-2026-8420", description: "Packaged books", dropLocation: "Batticaloa Transfer Hub", receivedAt: "2026-12-12T07:00:00+05:30", valueLkr: 1450 },
  { reference: "BB-2026-8418", description: "Textile swatches", dropLocation: "Polonnaruwa roadside stop", receivedAt: "2026-12-12T06:55:00+05:30", valueLkr: 1750, customerReceiver: { name: "S. Perera", phone: "+94 77 000 0148" } },
  { reference: "BB-2026-8417", description: "Stationery supplies", dropLocation: "Dambulla", receivedAt: "2026-12-12T06:50:00+05:30", valueLkr: 950 },
  { reference: "BB-2026-8416", description: "Sample display set", dropLocation: "Batticaloa Transfer Hub", receivedAt: "2026-12-12T06:45:00+05:30", valueLkr: 2400 },
];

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
