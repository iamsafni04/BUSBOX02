// Supplies one demo hub batch and records its confirmed transfer into bus custody.

interface HubParcel {
  status: "AT_ORIGIN_HUB" | "IN_TRANSIT";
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
  sourceHub: "",
  conductor: "Conductor",
  via: "",
  parcels: [] as HubParcel[],
};

/** Separates waiting and received parcels using the saved hub receipt. */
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
  };
}

/** Reads an existing demo receipt without allowing conductors to create one. */
export function loadHubBatchReceipt(): HubBatchReceipt | null {
  try {
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    return saved && Number.isFinite(Date.parse(saved)) ? { receivedAt: saved } : null;
  } catch {
    return null;
  }
}
