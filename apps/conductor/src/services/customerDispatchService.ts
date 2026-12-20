// Tracks completed roadside deliveries for the current Conductor demo tab.
import type { ParcelStatus } from "@busbox/database";
import type { OnboardParcel } from "./onboardParcelService";
import { calculateDeliveryCommission } from "./revenueService";

export type DispatchParcel = OnboardParcel & { customerReceiver: { name: string; phone: string } };

interface DispatchReceipt {
  reference: string;
  deliveredAt: string;
}

export interface DispatchHistoryRow extends DispatchReceipt {
  dispatchStop: string;
  confirmation: string;
  receiverName: string;
  revenueLkr: number;
  status: Extract<ParcelStatus, "DELIVERED">;
}

const SESSION_KEY = "busbox.conductor.customerDispatches";
const DEMO_CUSTOMER_DELIVERY_CHARGE_LKR = 7500;
const sampleHistory: DispatchHistoryRow[] = [
  { reference: "BB-2026-8408", dispatchStop: "Polonnaruwa roadside stop", confirmation: "Collection code", receiverName: "A. Jayasinghe", revenueLkr: calculateDeliveryCommission(7500), deliveredAt: "2026-12-15T11:20:00+05:30", status: "DELIVERED" },
  { reference: "BB-2026-8405", dispatchStop: "Dambulla", confirmation: "Collection code", receiverName: "M. Silva", revenueLkr: calculateDeliveryCommission(6000), deliveredAt: "2026-12-15T09:10:00+05:30", status: "DELIVERED" },
];

/** Identifies parcels assigned to a customer handover instead of a hub transfer. */
export function isCustomerDispatchParcel(parcel: OnboardParcel): parcel is DispatchParcel {
  return Boolean(parcel.customerReceiver);
}

/** Finds a full parcel reference or the four-digit shortcut for the demo route. */
export function findDispatchReference(value: string, parcels: readonly { reference: string }[]) {
  const input = value.trim().toUpperCase();
  const reference = /^\d{4}$/.test(input) ? `BB-2026-${input}` : input;
  return parcels.find((parcel) => parcel.reference === reference)?.reference;
}

/** Generates a one-time demo code for this attempt without sending an SMS. */
export function createDemoDispatchCode() {
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(random % 1_000_000).padStart(6, "0");
}

/** Restores one receipt per parcel and skips malformed session data. */
export function loadCustomerDispatches(): DispatchReceipt[] {
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];

    const receipts = new Map<string, DispatchReceipt>();
    for (const item of saved) {
      if (typeof item?.reference === "string" && typeof item.deliveredAt === "string" && Number.isFinite(Date.parse(item.deliveredAt))) {
        receipts.set(item.reference, { reference: item.reference, deliveredAt: item.deliveredAt });
      }
    }
    return [...receipts.values()];
  } catch {
    return [];
  }
}

/** Stores only the parcel reference and completion time for each handover. */
export function saveCustomerDispatches(receipts: DispatchReceipt[]) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(receipts));
  } catch {
    // The demo remains usable when browser storage is unavailable.
  }
}

/** Records one confirmed customer handover for an eligible parcel. */
export function recordCustomerDispatch(
  receipts: DispatchReceipt[],
  inventory: OnboardParcel[],
  reference: string,
  deliveredAt: string,
) {
  const parcel = inventory.find((item) => item.reference === reference);
  if (!parcel || !isCustomerDispatchParcel(parcel) || receipts.some((receipt) => receipt.reference === reference)) {
    return receipts;
  }
  return [{ reference, deliveredAt }, ...receipts];
}

/** Resolves valid current-trip receipts before they affect inventory or delivery counts. */
export function getCompletedCustomerDispatches(receipts: DispatchReceipt[], inventory: OnboardParcel[]): DispatchHistoryRow[] {
  return receipts.flatMap((receipt) => {
    const parcel = inventory.find((item) => item.reference === receipt.reference);
    return parcel && isCustomerDispatchParcel(parcel)
      ? [{
        ...receipt,
        dispatchStop: parcel.dropLocation,
        confirmation: "OTP + bill QR",
        receiverName: parcel.customerReceiver.name,
        revenueLkr: calculateDeliveryCommission(DEMO_CUSTOMER_DELIVERY_CHARGE_LKR),
        status: "DELIVERED" as const,
      }]
      : [];
  });
}

/** Shows completed handovers above the sample history for this trip. */
export function getCustomerDispatchHistory(completed: DispatchHistoryRow[]) {
  return [...completed, ...sampleHistory];
}
