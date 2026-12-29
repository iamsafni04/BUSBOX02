// Supabase services for Saved Stops, Complaints, Notifications, and Loyalty Points.
import { supabase } from "../lib/supabase";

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

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Convert a team complaints.status string into one of the UI badge labels.
function normalizeComplaintStatus(raw: string): ComplaintCase["status"] {
  const lower = raw.toLowerCase();
  if (lower.includes("resolve") || lower.includes("closed")) return "Resolved";
  if (lower.includes("review") || lower.includes("progress")) return "Under review";
  return "Submitted";
}

// Pick the best icon and route for a notification message from public.notifications.
function parseNotificationRow(row: {
  id: string;
  recipient_id: string;
  message: string;
  read_at: string | null;
  created_at: string;
}): NotificationItem {
  const [firstPart, ...rest] = row.message.split(" — ");
  const title = rest.length > 0 ? firstPart : "Shipment update";
  const message = rest.length > 0 ? rest.join(" — ") : row.message;
  const lower = row.message.toLowerCase();

  let icon: NotificationIconType = "transit";
  let targetPath = "/live-tracking";

  if (lower.includes("complaint") || lower.includes("cb-")) {
    icon = "complaint";
    targetPath = "/complaints";
  } else if (lower.includes("qr")) {
    icon = "qr";
    targetPath = "/booking-confirmation";
  } else if (lower.includes("deliver")) {
    icon = "delivered";
    targetPath = "/history";
  } else if (lower.includes("hub")) {
    icon = "hub";
    targetPath = "/my-parcels";
  }

  return {
    id: row.id,
    customerId: row.recipient_id,
    title,
    message,
    icon,
    targetPath,
    unread: row.read_at === null,
    createdAt: row.created_at,
  };
}

// Fetch saved stops and hubs from public.customer_saved_locations.
export async function getSavedLocations(customerId: string): Promise<SavedLocation[]> {
  const { data, error } = await supabase
    .from("customer_saved_locations")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    name: row.name,
    subtitle: row.subtitle,
    type: row.type === "Hub" ? "Hub" : "Stop",
    note: row.note,
    details: row.details,
    createdAt: row.created_at,
  }));
}

// Insert a new saved stop or hub into public.customer_saved_locations.
export async function addSavedLocation(
  customerId: string,
  input: { name: string; type: "Hub" | "Stop"; details?: string }
): Promise<SavedLocation> {
  const payload = {
    customer_id: customerId,
    name: input.name.trim(),
    subtitle: input.type === "Hub" ? "Regional Hub" : "Roadside stop",
    type: input.type,
    note: input.type === "Hub" ? "Parcel drop-off and collection" : "Roadside handoff",
    details: input.details?.trim() || "Saved BusBox customer location.",
  };

  const { data, error } = await supabase
    .from("customer_saved_locations")
    .insert(payload)
    .select()
    .single();

  if (error || !data) throw new Error(error?.message || "Could not save location.");

  return {
    id: data.id,
    customerId: data.customer_id,
    name: data.name,
    subtitle: data.subtitle,
    type: data.type === "Hub" ? "Hub" : "Stop",
    note: data.note,
    details: data.details,
    createdAt: data.created_at,
  };
}

// Delete a saved stop or hub belonging to the signed-in customer.
export async function deleteSavedLocation(
  customerId: string,
  locationId: string
): Promise<void> {
  const { error } = await supabase
    .from("customer_saved_locations")
    .delete()
    .eq("id", locationId)
    .eq("customer_id", customerId);

  if (error) throw new Error(error.message);
}

// Fetch submitted complaints for the signed-in customer's parcels from public.complaints.
export async function getComplaints(customerId: string): Promise<ComplaintCase[]> {
  const { data, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    caseId: row.id,
    customerId,
    bookingId: row.parcel_id ?? "General",
    title: row.complaint_type,
    description: row.description,
    status: normalizeComplaintStatus(row.status),
    createdAt: row.created_at ?? new Date().toISOString(),
  }));
}

// Insert a new complaint row into public.complaints and notify the customer.
export async function submitComplaint(
  customerId: string,
  input: { bookingId: string; category: string; description: string }
): Promise<ComplaintCase> {
  const caseId = `CB-${Math.floor(1000 + Math.random() * 9000)}`;

  const { data, error } = await supabase
    .from("complaints")
    .insert({
      id: caseId,
      parcel_id: input.bookingId,
      complaint_type: input.category,
      stop_or_hub: "Customer Portal",
      description: input.description.trim(),
      status: "Submitted",
    })
    .select()
    .single();

  if (error || !data) throw new Error(error?.message || "Could not submit complaint.");

  await addNotification(customerId, {
    title: "Complaint submitted",
    message: `${caseId} · ${input.category} for parcel ${input.bookingId}`,
    icon: "complaint",
    targetPath: "/complaints",
  });

  return {
    caseId: data.id,
    customerId,
    bookingId: data.parcel_id ?? input.bookingId,
    title: data.complaint_type,
    description: data.description,
    status: normalizeComplaintStatus(data.status),
    createdAt: data.created_at ?? new Date().toISOString(),
  };
}

// Fetch customer notifications from public.notifications.
export async function getNotifications(customerId: string): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", customerId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(parseNotificationRow);
}

// Insert a new notification into public.notifications.
export async function addNotification(
  customerId: string,
  input: {
    title: string;
    message: string;
    icon: NotificationIconType;
    targetPath: string;
  }
): Promise<NotificationItem> {
  const combinedMessage = `${input.title} — ${input.message}`;
  const { data, error } = await supabase
    .from("notifications")
    .insert({
      recipient_id: customerId,
      message: combinedMessage,
    })
    .select()
    .single();

  if (error || !data) throw new Error(error?.message || "Could not save notification.");
  return parseNotificationRow(data);
}

// Mark one notification as read by setting read_at.
export async function markNotificationRead(
  customerId: string,
  notificationId: string
): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", customerId);

  if (error) throw new Error(error.message);
}

// Mark every unread notification for this customer as read.
export async function markAllNotificationsRead(customerId: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", customerId)
    .is("read_at", null);

  if (error) throw new Error(error.message);
}

// Compute loyalty points totals and history rows from the customer's paid orders.
export async function getLoyaltySummary(customerId: string): Promise<LoyaltySummary> {
  const { data, error } = await supabase
    .from("orders")
    .select("id, parcel_id, created_at, status")
    .eq("customer_id", customerId)
    .eq("status", "PAID")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const activity: PointsActivityItem[] = (data ?? []).map((order) => ({
    id: order.id,
    customerId,
    type: "earned",
    label: `Booking ${order.parcel_id ?? order.id.slice(0, 8)}`,
    date: formatShortDate(order.created_at),
    points: 150,
    createdAt: order.created_at,
  }));

  const pointsEarned = activity.reduce((sum, item) => sum + item.points, 0);

  return {
    availablePoints: pointsEarned,
    pointsEarned,
    pointsUsed: 0,
    activity,
  };
}

// Listen for new or updated notifications for the signed-in customer in real time.
export function subscribeToNotifications(
  customerId: string,
  onChange: () => void
): () => void {
  const channelName = `notifications-${customerId}-${Math.random().toString(36).slice(2, 7)}`;
  const channel = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `recipient_id=eq.${customerId}`,
      },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}