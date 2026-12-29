// Keep live completed deliveries separate from the sample trip history.
import { conductorRequest } from "./dashboardService";
import type { ConductorSession } from "./conductorAuth";
import type { DispatchHistoryRow } from "./customerDispatchService";
import { calculateDeliveryCommission } from "./revenueService";

export interface DeliveredParcel {
  reference: string;
  receiverName: string;
  deliveryStop: string;
  method: "Dispatch" | "Hub";
  deliveredAt: string;
  revenueLkr: number;
}

/** A hub transfer is not a completed delivery; reject stale or unrelated rows. */
export async function loadDelivered(session: ConductorSession, signal: AbortSignal, expectedTripId?: string): Promise<DeliveredParcel[] | null> {
  const { manifest } = await conductorRequest(session.token, "/v1/me/trips/current/delivered", signal);
  if (manifest === null) return null;
  if (manifest.conductorId !== session.id || (expectedTripId !== undefined && manifest.tripId !== expectedTripId) || typeof manifest.tripId !== "string" ||
      !manifest.tripId.trim() || !Array.isArray(manifest.deliveries)) throw new Error("Invalid delivery history");
  const seen = new Set<string>();
  const rows: DeliveredParcel[] = [];
  for (const row of manifest.deliveries) {
    if (row.tripId !== manifest.tripId || row.status !== "DELIVERED" ||
        ![row.reference, row.receiverName, row.deliveryStop, row.deliveredAt].every(v => typeof v === "string" && v.trim()) ||
        !["Dispatch", "Hub"].includes(row.method) || !Number.isFinite(Date.parse(row.deliveredAt)) ||
        !Number.isSafeInteger(row.revenueMinor) || row.revenueMinor < 0 || seen.has(row.reference.trim())) {
      throw new Error("Invalid delivery record");
    }
    seen.add(row.reference.trim());
    rows.push({ reference: row.reference.trim(), receiverName: row.receiverName, deliveryStop: row.deliveryStop,
      method: row.method, deliveredAt: row.deliveredAt, revenueLkr: row.revenueMinor / 100 });
  }
  return rows.sort((a, b) => Date.parse(b.deliveredAt) - Date.parse(a.deliveredAt));
}

// This represents a completed collection. A transfer to another hub is still in transit.
const completedHubCollection: DeliveredParcel = {
  reference: "BB-2026-8402",
  receiverName: "K. Fernando",
  deliveryStop: "Batticaloa Transfer Hub",
  method: "Hub",
  deliveredAt: "2026-12-14T16:45:00+05:30",
  revenueLkr: calculateDeliveryCommission(9500),
};

/** Builds the delivered list from completed handovers, with the newest delivery first. */
export function getDeliveredHistory(customerHistory: DispatchHistoryRow[]): DeliveredParcel[] {
  const customerDeliveries: DeliveredParcel[] = customerHistory.map((receipt) => ({
    reference: receipt.reference,
    receiverName: receipt.receiverName,
    deliveryStop: receipt.dispatchStop,
    method: "Dispatch",
    deliveredAt: receipt.deliveredAt,
    revenueLkr: receipt.revenueLkr,
  }));

  return [...customerDeliveries, completedHubCollection]
    .sort((first, second) => Date.parse(second.deliveredAt) - Date.parse(first.deliveredAt));
}
