// Async parcel booking, shipment list, history, and live tracking service.
// When shared Supabase tables are ready, only the inside of these functions will change to Supabase queries.
import type { ParcelStatus } from "@busbox/database";
import { readStore, writeStore } from "./storageHelper";
import { addLoyaltyTransaction, addNotification } from "./portalService";

// Parcel status labels displayed in Customer Portal badges and filters.
export type CustomerParcelStatusLabel =
  | "Booked"
  | "QR Labeled"
  | "In Transit"
  | "At Hub"
  | "Delivered";

// Full parcel record returned by the Customer Portal services.
export type CustomerParcel = {
  bookingId: string;
  customerId: string;
  senderName: string;
  senderPhone: string;
  originCity: string;
  receiverName: string;
  receiverPhone: string;
  destinationCity: string;
  route: string;
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "roadside" | "nearest-hub";
  destinationMethod: "roadside" | "nearest-hub";
  collectionType: "Roadside" | "Nearest Hub";
  weightKg: number;
  dimensionsCm: string;
  category: string;
  currentBusOrHub: string;
  busPlate: string;
  conductorName: string;
  currentLocation: string;
  headingDeg: number;
  otpCode: string;
  feeLkr: number;
  status: ParcelStatus;
  statusLabel: CustomerParcelStatusLabel;
  actionLabel: "Track Live" | "Receipt" | "View Hub";
  createdAt: string;
};

// One row in the Shipment History page.
export type ParcelHistoryItem = {
  id: string;
  customerId: string;
  bookingId: string;
  route: string;
  updateText: string;
  dateLabel: string;
  status: CustomerParcelStatusLabel;
  createdAt: string;
};

// Input required when a customer confirms a new booking.
export type CreateBookingInput = {
  senderName: string;
  senderPhone: string;
  originCity: string;
  receiverName: string;
  receiverPhone: string;
  destinationCity: string;
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "roadside" | "nearest-hub";
  destinationMethod: "roadside" | "nearest-hub";
  weightKg: number;
  dimensionsCm: string;
  category: string;
};

const PARCELS_KEY = "busbox_customer_parcels";
const HISTORY_KEY = "busbox_customer_history";

// Format a readable date label like "24 Dec 2026".
function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Generate a unique BusBox Booking ID (BBX-YYYY-NNNN).
function generateBookingId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `BBX-${year}-${suffix}`;
}

// Generate a 6-digit handover OTP for receiver verification.
function generateOtpCode(): string {
  return `#${Math.floor(100000 + Math.random() * 900000)}`;
}

// Calculate parcel delivery fee in LKR based on weight and service tier.
export function calculateBookingFee(
  weightKg: number,
  serviceType: "hub-roadside" | "door-to-door"
): { baseFee: number; serviceFee: number; totalLkr: number } {
  const safeWeight = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 1;
  const baseFee = Math.round(650 + safeWeight * 150);
  const serviceFee = serviceType === "door-to-door" ? 450 : 250;
  return {
    baseFee,
    serviceFee,
    totalLkr: baseFee + serviceFee,
  };
}

// Fetch all parcels belonging to the signed-in customer (newest first).
export async function getMyParcels(customerId: string): Promise<CustomerParcel[]> {
  const all = readStore<CustomerParcel[]>(PARCELS_KEY, []);
  return all.filter((p) => p.customerId === customerId);
}

// Fetch one parcel by Booking ID (used by Booking Confirmation and Live Tracking).
export async function getParcelByBookingId(
  bookingId: string
): Promise<CustomerParcel | null> {
  const cleanId = bookingId.trim().toLowerCase();
  if (!cleanId) return null;
  const all = readStore<CustomerParcel[]>(PARCELS_KEY, []);
  return all.find((p) => p.bookingId.toLowerCase() === cleanId) ?? null;
}

// Fetch shipment history timeline entries for the signed-in customer.
export async function getMyHistory(customerId: string): Promise<ParcelHistoryItem[]> {
  const all = readStore<ParcelHistoryItem[]>(HISTORY_KEY, []);
  return all.filter((h) => h.customerId === customerId);
}

// Create a new booking, record history + loyalty points, and trigger a notification.
export async function createParcelBooking(
  customerId: string,
  input: CreateBookingInput
): Promise<CustomerParcel> {
  const now = new Date().toISOString();
  const bookingId = generateBookingId();
  const otpCode = generateOtpCode();
  const origin = input.originCity.trim() || "Colombo";
  const destination = input.destinationCity.trim() || "Jaffna";
  const route = `${origin} → ${destination}`;
  const { totalLkr } = calculateBookingFee(input.weightKg, input.serviceType);

  const parcel: CustomerParcel = {
    bookingId,
    customerId,
    senderName: input.senderName.trim(),
    senderPhone: input.senderPhone.trim(),
    originCity: origin,
    receiverName: input.receiverName.trim(),
    receiverPhone: input.receiverPhone.trim(),
    destinationCity: destination,
    route,
    serviceType: input.serviceType,
    originMethod: input.originMethod,
    destinationMethod: input.destinationMethod,
    collectionType: input.destinationMethod === "nearest-hub" ? "Nearest Hub" : "Roadside",
    weightKg: input.weightKg,
    dimensionsCm: input.dimensionsCm,
    category: input.category,
    currentBusOrHub:
      input.originMethod === "nearest-hub"
        ? `${origin} Hub (Awaiting Drop-off)`
        : "Awaiting First-Mile Bus",
    busPlate: "Pending bus assignment",
    conductorName: "Assigned at pickup",
    currentLocation: origin,
    headingDeg: 0,
    otpCode,
    feeLkr: totalLkr,
    status: "BOOKED",
    statusLabel: "Booked",
    actionLabel: "Track Live",
    createdAt: now,
  };

  const existingParcels = readStore<CustomerParcel[]>(PARCELS_KEY, []);
  writeStore(PARCELS_KEY, [parcel, ...existingParcels]);

  // Add a matching Shipment History entry.
  const historyEntry: ParcelHistoryItem = {
    id: `hist_${Date.now()}`,
    customerId,
    bookingId,
    route,
    updateText: `Booking created (${parcel.collectionType})`,
    dateLabel: formatShortDate(now),
    status: "Booked",
    createdAt: now,
  };
  const existingHistory = readStore<ParcelHistoryItem[]>(HISTORY_KEY, []);
  writeStore(HISTORY_KEY, [historyEntry, ...existingHistory]);

  // Award loyalty points for completing a parcel booking.
  await addLoyaltyTransaction(customerId, {
    type: "earned",
    label: `Booking ${bookingId}`,
    points: 150,
  });

  // Notify the customer that the booking was confirmed.
  await addNotification(customerId, {
    title: "Booking confirmed",
    message: `${bookingId} · ${route}`,
    icon: "transit",
    targetPath: `/booking-confirmation?id=${encodeURIComponent(bookingId)}`,
  });

  return parcel;
}
