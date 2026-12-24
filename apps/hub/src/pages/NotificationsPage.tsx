import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { hubApi } from "../services/hubApi";

interface NotificationRow {
  id: string;
  message: string;
  created_at: string;
}

const FALLBACK_NOTIFICATIONS: NotificationRow[] = [
  { id: "1", message: "Conductor confirmed BBX-90399 on WP-7731", created_at: "15 Dec 2026, 14:15" },
  { id: "2", message: "Incoming bus SP-8820 approaching Colombo Central Hub", created_at: "Today, 10:15" },
];

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>(FALLBACK_NOTIFICATIONS);

  useEffect(() => {
    let active = true;
    hubApi
      .getNotifications()
      .then((data) => {
        if (active && data.length > 0) {
          setItems(data as NotificationRow[]);
        }
      })
      .catch(() => {
        if (active) setItems(FALLBACK_NOTIFICATIONS);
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
        {items.map((n) => (
          <div key={n.id} className="py-3">
            <p className="font-semibold text-[#111827]">{n.message}</p>
            <p className="text-xs text-[#6B7280]">{n.created_at}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
