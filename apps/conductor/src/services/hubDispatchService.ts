// Reads the manifest and handover history for the demo receiving hub.
import type { OnboardParcel } from "./onboardParcelService";

export const RECEIVING_HUB = "Batticaloa Transfer Hub";
const SESSION_KEY = "busbox.conductor.hubDispatch.BB-T204";

interface HubDispatchReceipt {
  reference: string;
  handedOverAt: string;
}

interface HubDispatchParcel {
  reference: string;
  description: string;
  dropLocation: string;
  deliveryMethod: "Hub transfer";
  status: "IN_TRANSIT" | "AT_TRANSFER_HUB";
  receivedAt?: string;
}

/** Builds the manifest from parcels assigned to this hub and applies confirmed handovers. */
export function getHubDispatchBatch(inventory: OnboardParcel[], receipts: HubDispatchReceipt[]) {
  const waiting: HubDispatchParcel[] = [];
  const received: HubDispatchParcel[] = [];
  const handoverByReference = new Map(receipts.map((receipt) => [receipt.reference, receipt.handedOverAt]));

  for (const parcel of inventory) {
    if (parcel.dropLocation !== RECEIVING_HUB || parcel.status !== "IN_TRANSIT" || parcel.customerReceiver) continue;

    const handedOverAt = handoverByReference.get(parcel.reference);
    const details = {
      reference: parcel.reference,
      description: parcel.description,
      dropLocation: RECEIVING_HUB,
      deliveryMethod: "Hub transfer" as const,
    };

    if (handedOverAt) {
      received.push({ ...details, status: "AT_TRANSFER_HUB", receivedAt: handedOverAt });
    } else {
      waiting.push({ ...details, status: "IN_TRANSIT" });
    }
  }

  return { waiting, received };
}

/** Restores the confirmed handovers from this tab, skipping malformed session data. */
export function loadHubDispatches(): HubDispatchReceipt[] {
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];

    const receipts = new Map<string, HubDispatchReceipt>();
    for (const item of saved) {
      if (typeof item?.reference === "string" && typeof item.handedOverAt === "string" && Number.isFinite(Date.parse(item.handedOverAt))) {
        receipts.set(item.reference, { reference: item.reference, handedOverAt: item.handedOverAt });
      }
    }
    return [...receipts.values()];
  } catch {
    return [];
  }
}
