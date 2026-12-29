// Notifications page: shows parcel and complaint updates grouped by Today and Earlier.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCheck,
  ChevronRight,
  MapPin,
  MessageSquare,
  PackageCheck,
  QrCode,
  Truck,
} from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
  type NotificationIconType,
  type NotificationItem,
} from "../services/portalService";

type Props = {
  onCustomerCareClick?: () => void;
};

// Picks an icon for each notification type.
function renderNotificationIcon(type: NotificationIconType) {
  if (type === "transit") return <Truck className="h-[18px] w-[18px]" />;
  if (type === "complaint") return <MessageSquare className="h-[18px] w-[18px]" />;
  if (type === "qr") return <QrCode className="h-[18px] w-[18px]" />;
  if (type === "delivered") return <PackageCheck className="h-[18px] w-[18px]" />;
  return <MapPin className="h-[18px] w-[18px]" />;
}

// Check whether a timestamp falls on today's calendar date.
function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

// Format a friendly relative time label (e.g. "Just now", "15 min ago", "Yesterday").
function formatTimeAgo(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  return `${diffDay} days ago`;
}

// Shows the Notifications page with All/Unread tabs and Mark all as read.
export function NotificationsPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const { customer } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  // Fetch customer notifications on load and refresh live when new ones arrive.
  useEffect(() => {
    if (!customer) return;
    let active = true;

    async function loadNotifications() {
      const data = await getNotifications(customer!.id);
      if (active) setNotifications(data);
    }

    setLoading(true);
    loadNotifications().finally(() => {
      if (active) setLoading(false);
    });

    const unsubscribe = subscribeToNotifications(customer.id, () => {
      void loadNotifications();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [customer]);

  // Count how many notifications are unread.
  const unreadCount = notifications.filter((item) => item.unread).length;

  // Show all notifications or only unread ones.
  const visibleItems = notifications.filter((item) =>
    filter === "unread" ? item.unread : true
  );

  // Group notifications into Today and Earlier.
  const todayItems = visibleItems.filter((item) => isToday(item.createdAt));
  const earlierItems = visibleItems.filter((item) => !isToday(item.createdAt));

  // Mark every notification as read.
  async function handleMarkAllAsRead() {
    if (!customer) return;
    await markAllNotificationsRead(customer.id);
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  }

  // Mark a clicked notification as read and open its page.
  async function handleOpenNotification(item: NotificationItem) {
    if (customer && item.unread) {
      await markNotificationRead(customer.id, item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
      );
    }
    navigate(item.targetPath);
  }

  // Shows one section (Today or Earlier) of notifications.
  function renderGroup(heading: string, items: NotificationItem[]) {
    if (items.length === 0) return null;

    return (
      <div>
        <p className="pt-4 pb-2 text-xs font-bold text-[#6B7280]">{heading}</p>
        <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenNotification(item)}
              className="flex w-full cursor-pointer items-center gap-3 py-3 text-left transition hover:bg-[#F9FAFB]"
            >
              {/* Icon box: light red if unread, light gray if read */}
              <span
                className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[9px] ${
                  item.unread
                    ? "bg-[#FEF2F2] text-[#DC2626]"
                    : "bg-[#F9FAFB] text-[#6B7280]"
                }`}
              >
                {renderNotificationIcon(item.icon)}
              </span>

              {/* Title and short description */}
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm text-[#111827] ${
                    item.unread ? "font-bold" : "font-semibold"
                  }`}
                >
                  {item.title}
                </span>
                <span className="mt-0.5 block truncate text-xs text-[#6B7280]">
                  {item.message}
                </span>
              </span>

              {/* Time, red unread dot, and arrow */}
              <span className="flex w-36 shrink-0 items-center justify-end gap-3">
                <span className="text-xs font-medium text-[#6B7280]">
                  {formatTimeAgo(item.createdAt)}
                </span>
                {item.unread ? (
                  <span
                    aria-label="Unread"
                    className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]"
                  />
                ) : (
                  <span className="h-2 w-2 shrink-0" />
                )}
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <CustomerPortalShell
      title="Notifications"
      showCustomerBadge
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Page heading and Mark all as read button */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#111827]">Notifications</h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              Stay up to date on your shipments and support cases.
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark all as read</span>
          </button>
        </div>

        {/* Notifications card */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white px-6 pt-5 pb-5">
          {/* All and Unread filter buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`cursor-pointer rounded-lg px-3 py-2 text-xs transition ${
                filter === "all"
                  ? "bg-[#DC2626] font-semibold text-white"
                  : "border border-[#E5E7EB] bg-[#F9FAFB] font-medium text-[#6B7280] hover:bg-gray-100"
              }`}
            >
              All notifications
            </button>

            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition ${
                filter === "unread"
                  ? "bg-[#DC2626] font-semibold text-white"
                  : "border border-[#E5E7EB] bg-[#F9FAFB] font-medium text-[#6B7280] hover:bg-gray-100"
              }`}
            >
              <span>Unread</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  filter === "unread"
                    ? "bg-white/20 text-white"
                    : "bg-[#FEE2E2] text-[#B91C1C]"
                }`}
              >
                {unreadCount}
              </span>
            </button>
          </div>

          {/* Notification rows, or empty message if none */}
          {loading ? (
            <p className="py-10 text-center text-sm text-[#6B7280]">
              Loading notifications...
            </p>
          ) : visibleItems.length > 0 ? (
            <div>
              {renderGroup("Today", todayItems)}
              {renderGroup("Earlier", earlierItems)}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#111827]">
                {filter === "unread" ? "No unread notifications" : "No notifications yet"}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Updates from your parcel bookings and complaints will appear here.
              </p>
            </div>
          )}

          {/* Total count at the bottom */}
          <p className="pt-4 text-xs text-[#6B7280]">
            Showing {visibleItems.length}{" "}
            {visibleItems.length === 1 ? "notification" : "notifications"}
          </p>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
