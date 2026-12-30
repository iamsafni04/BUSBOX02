// Fetches and displays notifications for the Hub Portal.
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { hubApi } from "../services/hubApi";

interface NotificationRow {
  id: string;
  message: string;
  created_at: string;
}

// Check a Supabase value before reading its fields.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Use a fallback when a notification field is empty or not text.
function readText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

// Convert a database row into the fields shown in the notification list.
function mapNotificationRow(value: unknown): NotificationRow | null {
  if (!isRecord(value)) return null;
  const id = readText(value.id, "");
  if (!id) return null;

  return {
    id,
    message: readText(value.message, "Notification details unavailable"),
    created_at: readText(value.created_at, "Time unavailable"),
  };
}

// Loads and displays notifications for the signed-in operator.
export function NotificationsPage() {
  // Store notifications and the state of their database request.
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hubApi
      .getNotifications()
      .then((data) => {
        if (!active) return;
        setLoadError(null);
        setItems(
          data
            .map((value: unknown) => mapNotificationRow(value))
            .filter((item): item is NotificationRow => item !== null)
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setItems([]);
        setLoadError(error instanceof Error ? error.message : "Unable to load notifications.");
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-[#DC2626]" />
        <h2 className="text-lg font-bold text-[#111827]">Notifications Centre</h2>
      </div>
      <div className="mt-4 divide-y divide-[#F3F4F6] text-sm">
        {loadError ? (
          <p role="alert" className="py-3 text-sm text-[#B91C1C]">
            {loadError}
          </p>
        ) : isLoading ? (
          <p className="py-3 text-sm text-[#6B7280]">Loading notifications...</p>
        ) : items.length > 0 ? items.map((n) => (
          <div key={n.id} className="py-3">
            <p className="font-semibold text-[#111827]">{n.message}</p>
            <p className="text-xs text-[#6B7280]">{n.created_at}</p>
          </div>
        )) : (
          <p className="py-3 text-sm text-[#6B7280]">No notifications found.</p>
        )}
      </div>
    </div>
  );
}
