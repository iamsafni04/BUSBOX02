// TypeScript data models and default tariff fallback for the BusBox Admin Portal.
// All runtime records are fetched live from the shared Supabase database via adminApi.ts.

import type { ParcelStatus } from "@busbox/database";

/** Regional BusBox transfer hub managed by the Admin Portal. */
export interface AdminHub {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  managerName: string;
  managerEmail?: string;
  phone: string;
  activeParcels: number;
  dailyCapacity: number;
  status: "Active" | "Maintenance";
}

/** Registered Bus Management operator company provisioned & governed by Admin. */
export interface AdminBusOperator {
  id: string;
  profileId: string;
  companyName: string;
  managerName: string;
  email: string;
  phone: string;
  nicNumber: string;
  registrationNo: string;
  ntcPermitNo: string;
  approvalStatus: "PENDING" | "APPROVED" | "SUSPENDED";
  active: boolean;
  busCount: number;
}

/** B2B or individual customer account with KYC verification review and ban moderation controls. */
export interface AdminCustomer {
  id: string;
  name: string;
  accountType: "Corporate" | "Individual";
  phone: string;
  city: string;
  nicOrBr: string;
  verificationStatus: "Unverified" | "Verified" | "Rejected";
  totalBookings: number;
  codBalanceLkr: number;
  status: "Active" | "Banned";
  banReason?: string;
}

/** Staff user and portal access role record provisioned by the Admin Portal with government details. */
export interface AdminUserRole {
  id: string;
  name: string;
  email: string;
  phone: string;
  nicNumber: string;
  role: "Super Admin" | "Bus Manager" | "Hub Operator" | "Conductor";
  assignedScope: string;
  govCredential?: string;
  status: "Active" | "Suspended";
  lastActive: string;
}

/** Registered inter-city partner bus shown in Buses & Routes and Live Maps. */
export interface AdminBus {
  id: string;
  plateNumber: string;
  operatorName: string;
  routeName: string;
  conductorName: string;
  capacityKg: number;
  activeParcels: number;
  status: "On Route" | "At Hub" | "Breakdown";
  /** Real WGS84 GPS latitude on Sri Lanka's OpenStreetMap road network. */
  latitude: number;
  /** Real WGS84 GPS longitude on Sri Lanka's OpenStreetMap road network. */
  longitude: number;
  /** Optional current road polyline step index used during GPS route playback. */
  roadStepIndex?: number;
  /** Compass bearing in degrees: 0 = North, 45 = NE, 90 = East, 135 = SE, 180 = South, 315 = NW. */
  headingDeg: number;
  speedKmh: number;
  currentLocation: string;
}

/** Scheduled inter-city bus route connecting BusBox transfer hubs. */
export interface AdminRoute {
  id: string;
  routeCode: string;
  origin: string;
  destination: string;
  stops: string[];
  distanceKm: number;
  activeBuses: number;
  status: "Active" | "Paused";
}

/** End-to-end parcel record tracked across all 5 portals. */
export interface AdminParcel {
  bookingNumber: string;
  senderName: string;
  receiverName: string;
  routeSummary: string;
  currentLocation: string;
  status: ParcelStatus;
  weightKg: number;
  fareLkr: number;
  codAmountLkr: number;
  createdAt: string;
}

/** Conductor revenue, conductor payout, or COD customer settlement record. */
export interface AdminPayout {
  id: string;
  category: "Conductor Payout" | "COD Customer Payout";
  recipientName: string;
  reference: string;
  parcelsCount: number;
  amountLkr: number;
  status: "Pending" | "Paid";
  date: string;
}

/** Conductor revenue performance breakdown per bus. */
export interface ConductorRevenueRow {
  id: string;
  conductorName: string;
  busPlate: string;
  routeName: string;
  completedTrips: number;
  parcelsHandled: number;
  commissionLkr: number;
  codCollectedLkr: number;
}

/** Complaint, conductor road accident alert, or customer care ticket. */
export interface AdminIncident {
  id: string;
  type: "Conductor Accident" | "Customer Complaint" | "Customer Care";
  title: string;
  reporter: string;
  reference: string;
  location: string;
  severity: "Urgent" | "Medium" | "Normal";
  status: "Open" | "In Progress" | "Resolved";
  reportedAt: string;
}

/** Pricing rules applied across customer bookings and COD settlements. */
export interface AdminPricingConfig {
  baseFareLkr: number;
  ratePerKgLkr: number;
  transferHubFeeLkr: number;
  roadsidePickupFeeLkr: number;
  codCommissionPercent: number;
  conductorSharePercent: number;
}

/** Topbar notification alert entry. */
export interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  unread: boolean;
}

/** Empty baseline tariff shape used before live pricing_rules loads from Supabase. */
export const DEFAULT_PRICING: AdminPricingConfig = {
  baseFareLkr: 0,
  ratePerKgLkr: 0,
  transferHubFeeLkr: 0,
  roadsidePickupFeeLkr: 0,
  codCommissionPercent: 0,
  conductorSharePercent: 0,
};
