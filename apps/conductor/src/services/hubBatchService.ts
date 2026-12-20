// Supplies one demo hub batch and records its confirmed transfer into bus custody.
import type { ParcelRecord } from "@busbox/database";

interface HubParcel extends Pick<ParcelRecord, "status"> {
  reference: string;
  description: string;
  dropLocation: string;
  deliveryMethod: "Hub transfer" | "Roadside delivery";
  customerReceiver?: { name: string; phone: string };
  valueLkr: number;
  receivedAt?: string;
}

interface HubBatchReceipt {
  receivedAt: string;
}

const SESSION_KEY = "busbox.conductor.hubBatch.BB-T204";

export const hubBatch = {
  sourceHub: "Colombo Central Hub",
  conductor: "Hamza",
  via: "Polonnaruwa",
  parcels: [
    {
      reference: "BB-2026-8412", description: "Printed documents · 1 envelope",
      dropLocation: "Batticaloa Transfer Hub", deliveryMethod: "Hub transfer",
      status: "IN_TRANSIT", receivedAt: "2026-12-12T07:05:00+05:30", valueLkr: 1800,
    },
    {
      reference: "BB-2026-8414", description: "Retail accessories · 1 box",
      dropLocation: "Polonnaruwa roadside stop", deliveryMethod: "Roadside delivery",
      customerReceiver: { name: "N. Perera", phone: "+94 77 000 0142" },
      status: "AT_ORIGIN_HUB", valueLkr: 2400,
    },
    {
      reference: "BB-2026-8415", description: "Packaged tea samples · 1 box",
      dropLocation: "Batticaloa Transfer Hub", deliveryMethod: "Hub transfer",
      status: "AT_ORIGIN_HUB", valueLkr: 1250,
    },
  ] satisfies HubParcel[],
};

const waiting = hubBatch.parcels.filter(({ status }) => status === "AT_ORIGIN_HUB");

/** Derives waiting and received parcels from the confirmed receipt, without counting staged scans. */
export function getHubBatch(receipt: HubBatchReceipt | null) {
  const parcels: HubParcel[] = hubBatch.parcels.map((parcel) => {
    if (parcel.status === "AT_ORIGIN_HUB" && receipt) {
      return { ...parcel, status: "IN_TRANSIT", receivedAt: receipt.receivedAt };
    }
    return parcel;
  });

  return {
    ...hubBatch,
    waiting: parcels.filter(({ status }) => status === "AT_ORIGIN_HUB"),
    received: parcels.filter(({ status }) => status === "IN_TRANSIT"),
    newlyReceivedCount: receipt ? waiting.length : 0,
  };
}

/** Accepts only a complete set of distinct references assigned to this bus. */
export function confirmHubBatch(scanned: readonly string[], receivedAt: string): HubBatchReceipt | null {
  if (scanned.length !== waiting.length || !waiting.every(({ reference }) => scanned.includes(reference))) {
    return null;
  }
  return { receivedAt };
}

/** Restores a previously confirmed batch from this tab. Unconfirmed scans stay on the page. */
export function loadHubBatchReceipt(): HubBatchReceipt | null {
  try {
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    return saved && Number.isFinite(Date.parse(saved)) ? { receivedAt: saved } : null;
  } catch {
    return null;
  }
}

/** Saves the confirmation time only. The same batch cannot be received twice. */
export function saveHubBatchReceipt(receipt: HubBatchReceipt) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, receipt.receivedAt);
  } catch {
    // The demo remains usable when browser storage is unavailable.
  }
}
