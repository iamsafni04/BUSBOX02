// Sample data for the Customer Portal (will connect to the backend API later).
import { DEMO_HUBS, DEMO_LIVE_BUSES, type ParcelStatus } from "@busbox/database";

// Data format for one parcel shipment.
export type CustomerShipment = {
  bookingId: string;
  receiver: string;
  route: string;
  currentBusOrHub: string;
  collectionType: "Roadside" | "Nearest Hub";
  otpCode: string;
  feeLkr: number;
  status: ParcelStatus;
  statusLabel: "In Transit" | "At Hub" | "QR Labeled" | "Delivered" | "Ready" | "Booked";
  actionLabel: "Track Live" | "Receipt" | "View Hub";
};

// Data format for one loyalty points history row.
export type PointsActivityItem = {
  id: string;
  type: "earned" | "used";
  label: string;
  date: string;
  points: string;
};

// Sample parcels used across the Customer Portal.
export const CUSTOMER_SHIPMENTS: CustomerShipment[] = [
  {
    bookingId: "BB-2026-8412",
    receiver: "S. Piraveen (Jaffna)",
    route: "Moratuwa → Jaffna",
    currentBusOrHub: "Bus C (NP-GA-2104)",
    collectionType: "Roadside",
    otpCode: "#4821",
    feeLkr: 1450,
    status: "IN_TRANSIT",
    statusLabel: "In Transit",
    actionLabel: "Track Live",
  },
  {
    bookingId: "BB-2026-8411",
    receiver: "Kandy Meds Ltd",
    route: "Colombo → Kandy",
    currentBusOrHub: "Colombo Hub (QR Ready)",
    collectionType: "Nearest Hub",
    otpCode: "#7714",
    feeLkr: 850,
    status: "AT_ORIGIN_HUB",
    statusLabel: "QR Labeled",
    actionLabel: "Track Live",
  },
  {
    bookingId: "BB-2026-8410",
    receiver: "Lanka Textiles",
    route: "Galle → Colombo",
    currentBusOrHub: "Roadside Handover",
    collectionType: "Roadside",
    otpCode: "Verified",
    feeLkr: 950,
    status: "DELIVERED",
    statusLabel: "Delivered",
    actionLabel: "Receipt",
  },
  {
    bookingId: "BB-2026-8409",
    receiver: "East Hardware",
    route: "Colombo → Batticaloa",
    currentBusOrHub: "Bus B (WP-ND-4521)",
    collectionType: "Roadside",
    otpCode: "#3190",
    feeLkr: 1200,
    status: "IN_TRANSIT",
    statusLabel: "In Transit",
    actionLabel: "Track Live",
  },
  {
    bookingId: "BB-2026-8408",
    receiver: "South Optics",
    route: "Negombo → Matara",
    currentBusOrHub: "Matara Southern Hub",
    collectionType: "Nearest Hub",
    otpCode: "#6042",
    feeLkr: 1100,
    status: "READY_FOR_COLLECTION",
    statusLabel: "At Hub",
    actionLabel: "View Hub",
  },
];

// Signed-in customer profile details and points summary.
export const CUSTOMER_PROFILE = {
  initials: "CM",
  name: "Customer Name",
  role: "B2B Customer",
  company: "Apex Auto Parts (Pvt) Ltd",
  nearestHub: "Colombo Central",
  email: "customer@apexautoparts.lk",
  phone: "+94 77 654 3210",
  address: "Not provided",
  availablePoints: 1240,
  pointsEarned: 1500,
  pointsUsed: 260,
};

// Sample loyalty points history rows.
export const POINTS_ACTIVITY: PointsActivityItem[] = [
  { id: "1", type: "earned", label: "Points earned", date: "15 Dec 2026", points: "+450" },
  { id: "2", type: "used", label: "Points used", date: "12 Dec 2026", points: "-160" },
  { id: "3", type: "earned", label: "Points earned", date: "08 Dec 2026", points: "+500" },
  { id: "4", type: "used", label: "Points used", date: "04 Dec 2026", points: "-100" },
  { id: "5", type: "earned", label: "Points earned", date: "01 Dec 2026", points: "+550" },
];

// Share hub and live bus data from @busbox/database.
export { DEMO_HUBS, DEMO_LIVE_BUSES };