// Supplies demo customer parcels and keeps roadside pickup receipts for the current tab.
import type { ParcelRecord } from "@busbox/database";

interface CustomerParcel extends Pick<ParcelRecord, "bookingNumber" | "senderName" | "receiverName" | "status"> {
  reference: string;
  senderPhone: string;
  receiverPhone: string;
  description: string;
  note: string;
}

interface CustomerBooking extends CustomerParcel {
  dropLocation: string;
  valueLkr: number;
  roadsideDelivery?: boolean;
}

export interface PickupReceipt {
  bookingNumber: string;
  receivedAt: string;
}

const SESSION_KEY = "busbox.conductor.customerPickups";

export const DEMO_SCAN_REFERENCE = "PRC-028491";
export const DEMO_BOOKING_NUMBER = "BBX-2026-1043";

const pending: CustomerBooking[] = [
  {
    bookingNumber: "BBX-2026-1049", reference: DEMO_SCAN_REFERENCE, status: "BOOKED",
    senderName: "J. Silva", senderPhone: "070 000 0107", receiverName: "R. Fernando", receiverPhone: "070 000 0108",
    description: "Books · 1 box", note: "Keep dry", dropLocation: "Batticaloa Transfer Hub", valueLkr: 1600,
  },
  {
    bookingNumber: DEMO_BOOKING_NUMBER, reference: "REF-10431", status: "BOOKED",
    senderName: "T. Perera", senderPhone: "070 000 0109", receiverName: "K. Kumar", receiverPhone: "070 000 0110",
    description: "Clothing · 1 bag", note: "Keep dry", dropLocation: "Polonnaruwa roadside stop", valueLkr: 2000, roadsideDelivery: true,
  },
];

interface ReceivedParcel extends CustomerParcel {
  receivedAt: string;
}

const history: ReceivedParcel[] = [
  {
    bookingNumber: "BBX-2026-1042", reference: "REF-10428", status: "PICKED_UP_ROADSIDE",
    senderName: "A. Perera", senderPhone: "070 000 0101", receiverName: "N. Silva", receiverPhone: "070 000 0102",
    description: "Clothing · 1 bag", note: "Keep dry", receivedAt: "2026-12-12T10:42:00+05:30",
  },
  {
    bookingNumber: "BBX-2026-1041", reference: "REF-10417", status: "PICKED_UP_ROADSIDE",
    senderName: "M. Fernando", senderPhone: "070 000 0103", receiverName: "D. Jayasinghe", receiverPhone: "070 000 0104",
    description: "Documents · 1 envelope", note: "Do not fold", receivedAt: "2026-12-12T09:18:00+05:30",
  },
  {
    bookingNumber: "BBX-2026-1040", reference: "REF-10402", status: "PICKED_UP_ROADSIDE",
    senderName: "S. Bandara", senderPhone: "070 000 0105", receiverName: "R. Kumar", receiverPhone: "070 000 0106",
    description: "Household items · 1 box", note: "Fragile", receivedAt: "2026-12-11T16:36:00+05:30",
  },
];

/** Restores valid receipts and discards unknown or duplicate booking numbers. */
export function loadCustomerPickups(): PickupReceipt[] {
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];

    const receipts = new Map<string, PickupReceipt>();
    for (const item of saved) {
      const parcel = pending.find(({ bookingNumber }) => bookingNumber === item?.bookingNumber);
      if (parcel && typeof item.receivedAt === "string" && Number.isFinite(Date.parse(item.receivedAt))) {
        receipts.set(parcel.bookingNumber, { bookingNumber: parcel.bookingNumber, receivedAt: item.receivedAt });
      }
    }
    return [...receipts.values()];
  } catch {
    return [];
  }
}

/** Persists only the booking IDs and times. The in-memory session still works if storage is blocked. */
export function saveCustomerPickups(receipts: PickupReceipt[]) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(receipts));
  } catch {
    // Browser storage is optional for this demo.
  }
}

/** Looks up either identifier against the current parcel status. */
export function findCustomerParcel(value: string, receipts: PickupReceipt[]): CustomerParcel | undefined {
  const term = value.trim().toUpperCase();
  const parcel = [...pending, ...history].find(({ bookingNumber, reference }) => bookingNumber === term || reference === term);
  if (parcel && receipts.some(({ bookingNumber }) => bookingNumber === parcel.bookingNumber)) {
    return { ...parcel, status: "PICKED_UP_ROADSIDE" };
  }
  return parcel;
}

/** Adds a receipt once, even when the same booking is submitted through both entry methods. */
export function recordCustomerPickup(receipts: PickupReceipt[], bookingNumber: string, receivedAt: string) {
  const parcel = findCustomerParcel(bookingNumber, receipts);
  if (parcel?.status !== "BOOKED") return receipts;
  return [{ bookingNumber: parcel.bookingNumber, receivedAt }, ...receipts];
}

/** Resolves confirmed pickups on this trip for both history and onboard custody. */
export function getConfirmedCustomerPickups(receipts: PickupReceipt[]) {
  return receipts.flatMap(({ bookingNumber, receivedAt }) => {
    const parcel = pending.find((booking) => booking.bookingNumber === bookingNumber);
    return parcel ? [{ ...parcel, status: "PICKED_UP_ROADSIDE" as const, receivedAt }] : [];
  });
}

/** Shows new receipts first and keeps the sample history visible below them. */
export function getCustomerReceiveHistory(receipts: PickupReceipt[]): ReceivedParcel[] {
  return [...getConfirmedCustomerPickups(receipts), ...history];
}
