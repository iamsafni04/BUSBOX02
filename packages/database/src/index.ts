// Shared TypeScript domain contracts used across all 5 BusBox portals and the Phase 2 database.

/** Portal role assigned to every authenticated user account. */
export type UserRole = "ADMIN" | "CUSTOMER" | "HUB_OPERATOR" | "CONDUCTOR" | "BUS_OPERATOR";

/** Standard lifecycle statuses tracked for every BusBox parcel. */
export type ParcelStatus =
  | "BOOKED"
  | "PICKED_UP_ROADSIDE"
  | "AT_ORIGIN_HUB"
  | "IN_TRANSIT"
  | "AT_TRANSFER_HUB"
  | "READY_FOR_COLLECTION"
  | "DELIVERED";

/** Regional transfer hub record managed by the Admin Portal. */
export interface HubRecord {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  activeParcels: number;
}

/** Partner inter-city bus with live corridor telemetry. */
export interface LiveBusTelemetry {
  plateNumber: string;
  routeName: string;
  conductorName: string;
  parcelCount: number;
  headingDeg: number;
  currentLocation: string;
  status: "ON_ROUTE" | "AT_HUB" | "BREAKDOWN";
}

/** Shared parcel record used across Customer, Hub, Conductor, and Admin views. */
export interface ParcelRecord {
  bookingNumber: string;
  senderName: string;
  receiverName: string;
  originCity: string;
  destinationCity: string;
  currentHubOrBus: string;
  status: ParcelStatus;
  weightKg: number;
  codAmountLkr: number;
}

/** Sample Sri Lankan regional hubs for frontend prototyping and demo flows. */
export const DEMO_HUBS: HubRecord[] = [
  { id: "hub-cmb", code: "CMB-01", name: "Colombo Central Hub", city: "Colombo", province: "Western", activeParcels: 48 },
  { id: "hub-kdy", code: "KDY-01", name: "Kandy Central Hub", city: "Kandy", province: "Central", activeParcels: 29 },
  { id: "hub-bco", code: "BCO-01", name: "Batticaloa Transfer Hub", city: "Batticaloa", province: "Eastern", activeParcels: 22 },
  { id: "hub-jaf", code: "JAF-01", name: "Jaffna North Hub", city: "Jaffna", province: "Northern", activeParcels: 19 },
  { id: "hub-gle", code: "GLE-01", name: "Galle Southern Hub", city: "Galle", province: "Southern", activeParcels: 15 },
];

/** Sample live buses matching the Moratuwa -> Colombo -> Batticaloa -> Jaffna network. */
export const DEMO_LIVE_BUSES: LiveBusTelemetry[] = [
  {
    plateNumber: "WP-NA-8832",
    routeName: "Moratuwa → Colombo",
    conductorName: "Nuwan Perera",
    parcelCount: 12,
    headingDeg: 0,
    currentLocation: "Passing Dehiwala",
    status: "ON_ROUTE",
  },
  {
    plateNumber: "WP-ND-4521",
    routeName: "Colombo → Batticaloa",
    conductorName: "Saman Kumara",
    parcelCount: 24,
    headingDeg: 45,
    currentLocation: "Approaching Dambulla",
    status: "ON_ROUTE",
  },
  {
    plateNumber: "NP-GA-2104",
    routeName: "Batticaloa → Jaffna",
    conductorName: "Ramesh Selvam",
    parcelCount: 18,
    headingDeg: 315,
    currentLocation: "Passing Kilinochchi",
    status: "ON_ROUTE",
  },
];

/** Sample inter-route parcels shared across all portals during frontend demo runs. */
export const DEMO_PARCELS: ParcelRecord[] = [
  {
    bookingNumber: "BBX-2026-8412",
    senderName: "Lanka Textile Traders",
    receiverName: "Northern Hardware Co.",
    originCity: "Moratuwa",
    destinationCity: "Jaffna",
    currentHubOrBus: "Bus NP-GA-2104 (Batticaloa → Jaffna)",
    status: "IN_TRANSIT",
    weightKg: 4.5,
    codAmountLkr: 14500,
  },
  {
    bookingNumber: "BBX-2026-9042",
    senderName: "Kasun Silva",
    receiverName: "Nimali Perera",
    originCity: "Colombo",
    destinationCity: "Kandy",
    currentHubOrBus: "Colombo Central Hub (CMB-01)",
    status: "AT_ORIGIN_HUB",
    weightKg: 2.4,
    codAmountLkr: 0,
  },
];
