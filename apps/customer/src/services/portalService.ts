// Async services for Saved Stops, Complaints, Notifications, and Loyalty Points.
// When shared Supabase tables are ready, only the inside of these functions will change to Supabase queries.
import { readStore, writeStore } from "./storageHelper";

// Saved favorite hub or roadside bus stop.
export type SavedLocation = {
  id: string;
  customerId: string;
  name: string;
  subtitle: string;
  type: "Hub" | "Stop";
  note: string;
  details: string;
  createdAt: string;
};

// Customer shipment complaint ticket.
export type ComplaintCase = {
  caseId: string;
  customerId: string;
  bookingId: string;
  title: string;
  description: string;
  status: "Under review" | "Submitted" | "Resolved";
  createdAt: string;
};

export type NotificationIconType = "transit" | "complaint" | "qr" | "delivered" | "hub";

// Single notification item shown in the Notifications inbox.
export type NotificationItem = {
  id: string;
  customerId: string;
  title: string;
  message: string;
  icon: NotificationIconType;
  targetPath: string;
  unread: boolean;
  createdAt: string;
};

// One earned or redeemed loyalty points row shown on the Profile page.
export type PointsActivityItem = {
  id: string;
  customerId: string;
  type: "earned" | "used";
  label: string;
  date: string;
  points: number;
  createdAt: string;
};

export type LoyaltySummary = {
  availablePoints: number;
  pointsEarned: number;
  pointsUsed: number;
  activity: PointsActivityItem[];
};

const LOCATIONS_KEY = "busbox_customer_saved_locations";
const COMPLAINTS_KEY = "busbox_customer_complaints";
const NOTIFICATIONS_KEY = "busbox_customer_notifications";
const LOYALTY_KEY = "busbox_customer_loyalty";

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// --- Saved Stops & Hubs ---

export async function getSavedLocations(customerId: string): Promise<SavedLocation[]> {
  const all = readStore<SavedLocation[]>(LOCATIONS_KEY, []);
  return all.filter((item) => item.customerId === customerId);
}

export async function addSavedLocation(
  customerId: string,
  input: { name: string; type: "Hub" | "Stop"; details?: string }
): Promise<SavedLocation> {
  const created: SavedLocation = {
    id: `loc_${Date.now()}`,
    customerId,
    name: input.name.trim(),
    subtitle: input.type === "Hub" ? "Regional Hub" : "Roadside stop",
    type: input.type,
    note: input.type === "Hub" ? "Parcel drop-off and collection" : "Roadside handoff",
    details: input.details?.trim() || "Saved BusBox customer location.",
    createdAt: new Date().toISOString(),
  };

  const all = readStore<SavedLocation[]>(LOCATIONS_KEY, []);
  writeStore(LOCATIONS_KEY, [created, ...all]);
  return created;
}

// Delete a saved stop or hub belonging to the signed-in customer.
export async function deleteSavedLocation(
  customerId: string,
  locationId: string
): Promise<void> {
  const all = readStore<SavedLocation[]>(LOCATIONS_KEY, []);
  const remaining = all.filter(
    (item) => !(item.customerId === customerId && item.id === locationId)
  );
  writeStore(LOCATIONS_KEY, remaining);
}

// --- Complaints ---

export async function getComplaints(customerId: string): Promise<ComplaintCase[]> {
  const all = readStore<ComplaintCase[]>(COMPLAINTS_KEY, []);
  return all.filter((item) => item.customerId === customerId);
}

export async function submitComplaint(
  customerId: string,
  input: { bookingId: string; category: string; description: string }
): Promise<ComplaintCase> {
  const all = readStore<ComplaintCase[]>(COMPLAINTS_KEY, []);
  const caseId = `CB-${1001 + all.length}`;

  const created: ComplaintCase = {
    caseId,
    customerId,
    bookingId: input.bookingId,
    title: input.category,
    description: input.description.trim(),
    status: "Submitted",
    createdAt: new Date().toISOString(),
  };

  writeStore(COMPLAINTS_KEY, [created, ...all]);

  await addNotification(customerId, {
    title: "Complaint submitted",
    message: `${caseId} · ${input.category} for parcel ${input.bookingId}`,
    icon: "complaint",
    targetPath: "/complaints",
  });

  return created;
}

// --- Notifications ---

export async function getNotifications(customerId: string): Promise<NotificationItem[]> {
  const all = readStore<NotificationItem[]>(NOTIFICATIONS_KEY, []);
  return all.filter((item) => item.customerId === customerId);
}

export async function addNotification(
  customerId: string,
  input: {
    title: string;
    message: string;
    icon: NotificationIconType;
    targetPath: string;
  }
): Promise<NotificationItem> {
  const created: NotificationItem = {
    id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    customerId,
    title: input.title,
    message: input.message,
    icon: input.icon,
    targetPath: input.targetPath,
    unread: true,
    createdAt: new Date().toISOString(),
  };

  const all = readStore<NotificationItem[]>(NOTIFICATIONS_KEY, []);
  writeStore(NOTIFICATIONS_KEY, [created, ...all]);
  return created;
}

export async function markNotificationRead(
  customerId: string,
  notificationId: string
): Promise<void> {
  const all = readStore<NotificationItem[]>(NOTIFICATIONS_KEY, []);
  const updated = all.map((item) =>
    item.customerId === customerId && item.id === notificationId
      ? { ...item, unread: false }
      : item
  );
  writeStore(NOTIFICATIONS_KEY, updated);
}

export async function markAllNotificationsRead(customerId: string): Promise<void> {
  const all = readStore<NotificationItem[]>(NOTIFICATIONS_KEY, []);
  const updated = all.map((item) =>
    item.customerId === customerId ? { ...item, unread: false } : item
  );
  writeStore(NOTIFICATIONS_KEY, updated);
}

// --- Loyalty Points ---

export async function addLoyaltyTransaction(
  customerId: string,
  input: { type: "earned" | "used"; label: string; points: number }
): Promise<PointsActivityItem> {
  const now = new Date().toISOString();
  const created: PointsActivityItem = {
    id: `pts_${Date.now()}`,
    customerId,
    type: input.type,
    label: input.label,
    date: formatShortDate(now),
    points: Math.abs(input.points),
    createdAt: now,
  };

  const all = readStore<PointsActivityItem[]>(LOYALTY_KEY, []);
  writeStore(LOYALTY_KEY, [created, ...all]);
  return created;
}

export async function getLoyaltySummary(customerId: string): Promise<LoyaltySummary> {
  const all = readStore<PointsActivityItem[]>(LOYALTY_KEY, []);
  const activity = all.filter((item) => item.customerId === customerId);

  const pointsEarned = activity
    .filter((item) => item.type === "earned")
    .reduce((sum, item) => sum + item.points, 0);
  const pointsUsed = activity
    .filter((item) => item.type === "used")
    .reduce((sum, item) => sum + item.points, 0);

  return {
    availablePoints: Math.max(0, pointsEarned - pointsUsed),
    pointsEarned,
    pointsUsed,
    activity,
  };
}
