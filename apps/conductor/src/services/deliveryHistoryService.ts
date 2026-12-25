// Combines completed customer deliveries with the trip's sample hub collection record.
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
