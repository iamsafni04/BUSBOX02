// Notifications page
import { useState } from "react";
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

type Props = {
  onCustomerCareClick?: () => void;
};

type NotificationIconType = "transit" | "complaint" | "qr" | "delivered" | "hub";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  time: string;
  group: "Today" | "Earlier";
  unread: boolean;
  icon: NotificationIconType;
  targetPath: string;
};

// Sample notifications shown in the list.
const initialNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Parcel in transit",
    message: "BB-2026-8412 · Moratuwa → Jaffna",
    time: "18 min ago",
    group: "Today",
    unread: true,
    icon: "transit",
    targetPath: "/live-tracking",
  },
  {
    id: "notif-2",
    title: "Complaint under review",
    message: "CB-1042 · Delivery delay for parcel BB-2026-8412",
    time: "1 hr ago",
    group: "Today",
    unread: true,
    icon: "complaint",
    targetPath: "/complaints",
  },
  {
    id: "notif-3",
    title: "QR label ready",
    message: "BB-2026-8411 · QR label is ready at Colombo Hub.",
    time: "3 hr ago",
    group: "Today",
    unread: false,
    icon: "qr",
    targetPath: "/booking-confirmation",
  },
  {
    id: "notif-4",
    title: "Parcel delivered",
    message: "BB-2026-8410 · Roadside handover verified.",
    time: "Yesterday",
    group: "Earlier",
    unread: false,
    icon: "delivered",
    targetPath: "/history",
  },
  {
    id: "notif-5",
    title: "Parcel arrived at hub",
    message: "BB-2026-8408 · Arrived at Matara Southern Hub.",
    time: "Yesterday",
    group: "Earlier",
    unread: false,
    icon: "hub",
    targetPath: "/my-parcels",
  },
  {
    id: "notif-6",
    title: "Complaint resolved",
    message: "CB-1040 · Receipt issue for parcel BB-2026-8410",
    time: "2 days ago",
    group: "Earlier",
    unread: false,
    icon: "complaint",
    targetPath: "/complaints",
  },
];

// Picks an icon for each notification type.
function renderNotificationIcon(type: NotificationIconType) {
  if (type === "transit") return <Truck className="h-[18px] w-[18px]" />;
  if (type === "complaint") return <MessageSquare className="h-[18px] w-[18px]" />;
  if (type === "qr") return <QrCode className="h-[18px] w-[18px]" />;
  if (type === "delivered") return <PackageCheck className="h-[18px] w-[18px]" />;
  return <MapPin className="h-[18px] w-[18px]" />;
}

// Shows the Notifications page with All/Unread tabs and Mark all as read.
export function NotificationsPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  // Count how many notifications are unread.
  const unreadCount = notifications.filter((item) => item.unread).length;

  // Show all notifications or only unread ones.
  const visibleItems = notifications.filter((item) =>
    filter === "unread" ? item.unread : true
  );

  // Group notifications into Today and Earlier.
  const todayItems = visibleItems.filter((item) => item.group === "Today");
  const earlierItems = visibleItems.filter((item) => item.group === "Earlier");

  // Mark every notification as read.
  function handleMarkAllAsRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  }

  // Mark a clicked notification as read and open its page.
  function handleOpenNotification(item: NotificationItem) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
    );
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
                <span className="text-xs font-medium text-[#6B7280]">{item.time}</span>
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
          {visibleItems.length > 0 ? (
            <div>
              {renderGroup("Today", todayItems)}
              {renderGroup("Earlier", earlierItems)}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#111827]">No unread notifications</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                You are all caught up on your shipments and support cases.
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
