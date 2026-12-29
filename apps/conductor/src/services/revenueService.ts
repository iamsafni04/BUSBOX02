// Builds the trip's demo revenue summary and transaction ledger from completed deliveries.
import type { DeliveredParcel } from "./deliveryHistoryService";

export const DELIVERY_COMMISSION_PERCENT = 10;

const missingParcelPenalty = {
  id: "missing-parcel-penalties",
  type: "Penalty",
  description: "Missing-parcel penalties",
  amountLkr: -350,
} as const;

/** Calculates earned commission on the delivery charge, in rupees rounded to cents. */
export function calculateDeliveryCommission(deliveryChargeLkr: number) {
  return Math.round(deliveryChargeLkr * DELIVERY_COMMISSION_PERCENT) / 100;
}

/** Creates a credit for each completed delivery and derives all totals from the ledger. */
export function getTripRevenue(deliveries: DeliveredParcel[]) {
  const deliveryCredits = deliveries.map((delivery) => ({
    id: delivery.reference,
    type: "Delivery credit" as const,
    reference: delivery.reference,
    deliveredAt: delivery.deliveredAt,
    method: delivery.method,
    description: delivery.deliveryStop,
    amountLkr: delivery.revenueLkr,
  }));
  const transactions = [...deliveryCredits, missingParcelPenalty];
  let deliveryCents = 0;
  let penaltyCents = 0;

  for (const entry of transactions) {
    const cents = Math.round(entry.amountLkr * 100);
    if (entry.type === "Delivery credit") deliveryCents += cents;
    else penaltyCents -= cents;
  }

  return {
    deliveryCredits,
    transactions,
    deliveryRevenueLkr: deliveryCents / 100,
    penaltiesLkr: penaltyCents / 100,
    netRevenueLkr: (deliveryCents - penaltyCents) / 100,
  };
}

export interface RevenueEntry {
  id: string;
  type: "Delivery credit" | "Penalty";
  reference?: string;
  deliveredAt?: string;
  method?: string;
  description: string;
  amountLkr: number;
}

export interface TripRevenue {
  deliveryCredits: (RevenueEntry & { deliveredAt: string })[];
  transactions: RevenueEntry[];
  deliveryRevenueLkr: number;
  penaltiesLkr: number;
  netRevenueLkr: number;
}
