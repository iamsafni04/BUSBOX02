// Frontend-first Admin Portal data store providing realistic Sri Lankan demo records.
// Phase 2 backend integration will swap these in-memory helpers for REST API calls.

import type { ParcelStatus } from "@busbox/database";

/** Regional BusBox transfer hub managed by the Admin Portal. */
export interface AdminHub {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  managerName: string;
  phone: string;
  activeParcels: number;
  dailyCapacity: number;
  status: "Active" | "Maintenance";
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
  /** Percentage coordinates on the Sri Lanka corridor canvas (0-100). */
  mapX: number;
  mapY: number;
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

export const INITIAL_HUBS: AdminHub[] = [
  {
    id: "hub-1",
    code: "CMB-01",
    name: "Colombo Central Hub",
    city: "Colombo",
    province: "Western",
    managerName: "Amna Perera",
    phone: "+94 11 245 8810",
    activeParcels: 48,
    dailyCapacity: 180,
    status: "Active",
  },
  {
    id: "hub-2",
    code: "KDY-01",
    name: "Kandy Central Hub",
    city: "Kandy",
    province: "Central",
    managerName: "Dilshan Bandara",
    phone: "+94 81 223 4190",
    activeParcels: 29,
    dailyCapacity: 110,
    status: "Active",
  },
  {
    id: "hub-3",
    code: "BCO-01",
    name: "Batticaloa Transfer Hub",
    city: "Batticaloa",
    province: "Eastern",
    managerName: "Fathima Nizar",
    phone: "+94 65 222 7045",
    activeParcels: 22,
    dailyCapacity: 95,
    status: "Active",
  },
  {
    id: "hub-4",
    code: "JAF-01",
    name: "Jaffna North Hub",
    city: "Jaffna",
    province: "Northern",
    managerName: "Karthik Rajan",
    phone: "+94 21 221 9302",
    activeParcels: 19,
    dailyCapacity: 90,
    status: "Active",
  },
  {
    id: "hub-5",
    code: "GLE-01",
    name: "Galle Southern Hub",
    city: "Galle",
    province: "Southern",
    managerName: "Tharindu Silva",
    phone: "+94 91 224 5108",
    activeParcels: 15,
    dailyCapacity: 80,
    status: "Active",
  },
];

export const INITIAL_CUSTOMERS: AdminCustomer[] = [
  {
    id: "cus-1",
    name: "Lanka Textile Traders (Pvt) Ltd",
    accountType: "Corporate",
    phone: "+94 77 412 8890",
    city: "Moratuwa",
    nicOrBr: "BR-PV-00219844",
    verificationStatus: "Verified",
    totalBookings: 142,
    codBalanceLkr: 48500,
    status: "Active",
  },
  {
    id: "cus-2",
    name: "Northern Hardware & Spares",
    accountType: "Corporate",
    phone: "+94 76 908 3311",
    city: "Jaffna",
    nicOrBr: "BR-PV-00187412",
    verificationStatus: "Verified",
    totalBookings: 89,
    codBalanceLkr: 24200,
    status: "Active",
  },
  {
    id: "cus-3",
    name: "Kasun Silva",
    accountType: "Individual",
    phone: "+94 71 554 0021",
    city: "Colombo 05",
    nicOrBr: "199824501823",
    verificationStatus: "Unverified",
    totalBookings: 0,
    codBalanceLkr: 0,
    status: "Active",
  },
  {
    id: "cus-4",
    name: "Eastern Pharma Distributors",
    accountType: "Corporate",
    phone: "+94 77 889 1204",
    city: "Batticaloa",
    nicOrBr: "BR-PV-00304411",
    verificationStatus: "Unverified",
    totalBookings: 0,
    codBalanceLkr: 0,
    status: "Active",
  },
  {
    id: "cus-5",
    name: "FastDeal Electronics",
    accountType: "Corporate",
    phone: "+94 70 331 9918",
    city: "Dehiwala",
    nicOrBr: "BR-PV-00112209",
    verificationStatus: "Rejected",
    totalBookings: 11,
    codBalanceLkr: 0,
    status: "Banned",
    banReason: "Repeated fake COD parcel cancellations",
  },
];

export const INITIAL_USERS: AdminUserRole[] = [
  {
    id: "usr-1",
    name: "Ahamed",
    email: "ahamed@busbox.lk",
    phone: "+94 77 100 0001",
    nicNumber: "200112345678",
    role: "Super Admin",
    assignedScope: "All Portals & Governance",
    govCredential: "SYS-ADMIN-001",
    status: "Active",
    lastActive: "Online now",
  },
  {
    id: "usr-2",
    name: "Atheef",
    email: "atheef@busbox.lk",
    phone: "+94 77 210 4412",
    nicNumber: "200123456789",
    role: "Bus Manager",
    assignedScope: "EastWest Intercity Coaches",
    govCredential: "BR-PV-009841 · NTC-RT-48",
    status: "Active",
    lastActive: "4 mins ago",
  },
  {
    id: "usr-3",
    name: "Amna",
    email: "amna@busbox.lk",
    phone: "+94 77 320 8821",
    nicNumber: "200134567890",
    role: "Hub Operator",
    assignedScope: "Colombo Central Hub (CMB-01)",
    govCredential: "EMP-CMB-014",
    status: "Active",
    lastActive: "9 mins ago",
  },
  {
    id: "usr-4",
    name: "Hamsa",
    email: "hamsa@busbox.lk",
    phone: "+94 77 450 9912",
    nicNumber: "200045678901",
    role: "Conductor",
    assignedScope: "Bus WP-ND-4521 · Colombo → Batticaloa",
    govCredential: "NTC-COND-88421",
    status: "Active",
    lastActive: "18 mins ago",
  },
];

export const INITIAL_BUSES: AdminBus[] = [
  {
    id: "bus-1",
    plateNumber: "NP-GA-2104",
    operatorName: "Northern Express Travels",
    routeName: "Batticaloa → Jaffna",
    conductorName: "Ramesh Selvam",
    capacityKg: 450,
    activeParcels: 18,
    status: "On Route",
    mapX: 57,
    mapY: 28,
    headingDeg: 325,
    speedKmh: 58,
    currentLocation: "Passing Kilinochchi",
  },
  {
    id: "bus-2",
    plateNumber: "WP-ND-4521",
    operatorName: "EastWest Intercity Coaches",
    routeName: "Colombo → Batticaloa",
    conductorName: "Saman Kumara",
    capacityKg: 500,
    activeParcels: 24,
    status: "On Route",
    mapX: 46,
    mapY: 54,
    headingDeg: 45,
    speedKmh: 52,
    currentLocation: "Approaching Dambulla",
  },
  {
    id: "bus-3",
    plateNumber: "WP-NA-8832",
    operatorName: "Western Metro Lines",
    routeName: "Moratuwa → Colombo",
    conductorName: "Nuwan Perera",
    capacityKg: 300,
    activeParcels: 12,
    status: "On Route",
    mapX: 35,
    mapY: 73,
    headingDeg: 0,
    speedKmh: 38,
    currentLocation: "Passing Dehiwala",
  },
  {
    id: "bus-4",
    plateNumber: "CP-KB-5190",
    operatorName: "Hill Country Logistics",
    routeName: "Colombo → Kandy",
    conductorName: "Chathura Jayawardena",
    capacityKg: 400,
    activeParcels: 20,
    status: "On Route",
    mapX: 42,
    mapY: 63,
    headingDeg: 55,
    speedKmh: 46,
    currentLocation: "Passing Kegalle",
  },
  {
    id: "bus-5",
    plateNumber: "SP-NC-7741",
    operatorName: "Southern Highway Express",
    routeName: "Colombo → Galle",
    conductorName: "Mahesh Gunasekara",
    capacityKg: 350,
    activeParcels: 9,
    status: "At Hub",
    mapX: 40,
    mapY: 88,
    headingDeg: 145,
    speedKmh: 0,
    currentLocation: "Galle Southern Hub",
  },
];

export const INITIAL_ROUTES: AdminRoute[] = [
  {
    id: "rt-1",
    routeCode: "RT-01",
    origin: "Moratuwa",
    destination: "Colombo",
    stops: ["Moratuwa", "Ratmalana", "Dehiwala", "Wellawatte", "Colombo Central Hub"],
    distanceKm: 21,
    activeBuses: 4,
    status: "Active",
  },
  {
    id: "rt-2",
    routeCode: "RT-48",
    origin: "Colombo",
    destination: "Batticaloa",
    stops: ["Colombo Central Hub", "Kurunegala", "Dambulla", "Polonnaruwa", "Batticaloa Hub"],
    distanceKm: 314,
    activeBuses: 6,
    status: "Active",
  },
  {
    id: "rt-3",
    routeCode: "RT-87",
    origin: "Batticaloa",
    destination: "Jaffna",
    stops: ["Batticaloa Hub", "Trincomalee", "Vavuniya", "Kilinochchi", "Jaffna North Hub"],
    distanceKm: 332,
    activeBuses: 5,
    status: "Active",
  },
  {
    id: "rt-4",
    routeCode: "RT-02",
    origin: "Colombo",
    destination: "Galle",
    stops: ["Colombo Central Hub", "Panadura", "Kalutara", "Ambalangoda", "Galle Hub"],
    distanceKm: 119,
    activeBuses: 3,
    status: "Active",
  },
];

export const INITIAL_PARCELS: AdminParcel[] = [
  {
    bookingNumber: "BBX-2026-8412",
    senderName: "Lanka Textile Traders",
    receiverName: "Northern Hardware Co.",
    routeSummary: "Moratuwa → Colombo → Batticaloa → Jaffna",
    currentLocation: "Bus NP-GA-2104 (Kilinochchi)",
    status: "IN_TRANSIT",
    weightKg: 4.5,
    fareLkr: 1650,
    codAmountLkr: 14500,
    createdAt: "Today, 07:15 AM",
  },
  {
    bookingNumber: "BBX-2026-9042",
    senderName: "Kasun Silva",
    receiverName: "Nimali Perera",
    routeSummary: "Colombo → Kandy",
    currentLocation: "Colombo Central Hub (CMB-01)",
    status: "AT_ORIGIN_HUB",
    weightKg: 2.4,
    fareLkr: 780,
    codAmountLkr: 0,
    createdAt: "Today, 09:40 AM",
  },
  {
    bookingNumber: "BBX-2026-8995",
    senderName: "Eastern Pharma Distributors",
    receiverName: "City Medics Jaffna",
    routeSummary: "Batticaloa → Jaffna",
    currentLocation: "Batticaloa Transfer Hub (BCO-01)",
    status: "AT_TRANSFER_HUB",
    weightKg: 6.0,
    fareLkr: 2100,
    codAmountLkr: 32000,
    createdAt: "Today, 08:20 AM",
  },
  {
    bookingNumber: "BBX-2026-8930",
    senderName: "Lanka Textile Traders",
    receiverName: "Ruhunu Garments",
    routeSummary: "Moratuwa → Colombo → Galle",
    currentLocation: "Bus WP-NA-8832 (Dehiwala)",
    status: "PICKED_UP_ROADSIDE",
    weightKg: 3.2,
    fareLkr: 1150,
    codAmountLkr: 8500,
    createdAt: "Today, 10:05 AM",
  },
  {
    bookingNumber: "BBX-2026-8840",
    senderName: "Northern Hardware & Spares",
    receiverName: "Apex Motors Colombo",
    routeSummary: "Jaffna → Batticaloa → Colombo",
    currentLocation: "Colombo Central Hub (Collected)",
    status: "DELIVERED",
    weightKg: 8.1,
    fareLkr: 2450,
    codAmountLkr: 19000,
    createdAt: "Yesterday, 04:50 PM",
  },
  {
    bookingNumber: "BBX-2026-9077",
    senderName: "Kasun Silva",
    receiverName: "Kandy Book Depot",
    routeSummary: "Colombo → Kandy",
    currentLocation: "Awaiting Roadside Pickup",
    status: "BOOKED",
    weightKg: 1.8,
    fareLkr: 620,
    codAmountLkr: 0,
    createdAt: "Today, 10:25 AM",
  },
];

export const INITIAL_CONDUCTOR_REVENUE: ConductorRevenueRow[] = [
  {
    id: "rev-1",
    conductorName: "Saman Kumara",
    busPlate: "WP-ND-4521",
    routeName: "Colombo → Batticaloa",
    completedTrips: 14,
    parcelsHandled: 196,
    commissionLkr: 34200,
    codCollectedLkr: 128500,
  },
  {
    id: "rev-2",
    conductorName: "Ramesh Selvam",
    busPlate: "NP-GA-2104",
    routeName: "Batticaloa → Jaffna",
    completedTrips: 11,
    parcelsHandled: 148,
    commissionLkr: 27900,
    codCollectedLkr: 94000,
  },
  {
    id: "rev-3",
    conductorName: "Nuwan Perera",
    busPlate: "WP-NA-8832",
    routeName: "Moratuwa → Colombo",
    completedTrips: 26,
    parcelsHandled: 162,
    commissionLkr: 18400,
    codCollectedLkr: 41200,
  },
];

export const INITIAL_PAYOUTS: AdminPayout[] = [
  {
    id: "pay-1",
    category: "Conductor Payout",
    recipientName: "Saman Kumara (WP-ND-4521)",
    reference: "PAY-COND-401",
    parcelsCount: 48,
    amountLkr: 18400,
    status: "Pending",
    date: "Today",
  },
  {
    id: "pay-2",
    category: "Conductor Payout",
    recipientName: "Ramesh Selvam (NP-GA-2104)",
    reference: "PAY-COND-402",
    parcelsCount: 36,
    amountLkr: 14200,
    status: "Pending",
    date: "Today",
  },
  {
    id: "pay-3",
    category: "COD Customer Payout",
    recipientName: "Lanka Textile Traders (Pvt) Ltd",
    reference: "COD-SETTLE-881",
    parcelsCount: 9,
    amountLkr: 48500,
    status: "Pending",
    date: "Today",
  },
  {
    id: "pay-4",
    category: "COD Customer Payout",
    recipientName: "Northern Hardware & Spares",
    reference: "COD-SETTLE-879",
    parcelsCount: 5,
    amountLkr: 24200,
    status: "Paid",
    date: "Yesterday",
  },
];

export const INITIAL_INCIDENTS: AdminIncident[] = [
  {
    id: "inc-1",
    type: "Conductor Accident",
    title: "Minor tyre puncture & roadside delay near Dambulla",
    reporter: "Saman Kumara (Conductor · WP-ND-4521)",
    reference: "ACC-2026-019",
    location: "Dambulla — A9 Highway",
    severity: "Urgent",
    status: "Open",
    reportedAt: "12 mins ago",
  },
  {
    id: "inc-2",
    type: "Customer Complaint",
    title: "Outer carton corner dented during transfer",
    reporter: "Lanka Textile Traders",
    reference: "CMP-2026-104",
    location: "Batticaloa Transfer Hub",
    severity: "Medium",
    status: "In Progress",
    reportedAt: "45 mins ago",
  },
  {
    id: "inc-3",
    type: "Customer Care",
    title: "Receiver requested alternate phone number for OTP",
    reporter: "Kasun Silva",
    reference: "CARE-2026-218",
    location: "Colombo → Kandy",
    severity: "Normal",
    status: "Open",
    reportedAt: "1 hr ago",
  },
  {
    id: "inc-4",
    type: "Conductor Accident",
    title: "Heavy rain traffic diversion — ETA shifted +25 mins",
    reporter: "Ramesh Selvam (Conductor · NP-GA-2104)",
    reference: "ACC-2026-018",
    location: "Kilinochchi Town",
    severity: "Medium",
    status: "Resolved",
    reportedAt: "Yesterday",
  },
];

export const INITIAL_PRICING: AdminPricingConfig = {
  baseFareLkr: 450,
  ratePerKgLkr: 140,
  transferHubFeeLkr: 180,
  roadsidePickupFeeLkr: 120,
  codCommissionPercent: 2.5,
  conductorSharePercent: 18,
};

export const INITIAL_NOTIFICATIONS: AdminNotification[] = [
  {
    id: "not-1",
    title: "Urgent Road Alert · Dambulla",
    detail: "Conductor Saman Kumara (WP-ND-4521) reported a minor roadside tyre issue.",
    timeAgo: "12m ago",
    unread: true,
  },
  {
    id: "not-2",
    title: "COD Settlement Ready",
    detail: "LKR 48,500 pending payout for Lanka Textile Traders (9 delivered parcels).",
    timeAgo: "35m ago",
    unread: true,
  },
  {
    id: "not-3",
    title: "New Hub Dispatch Batch",
    detail: "Batticaloa Transfer Hub dispatched 18 QR-verified parcels onto NP-GA-2104.",
    timeAgo: "1h ago",
    unread: false,
  },
];
