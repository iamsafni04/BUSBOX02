// Lists recent trip and report notifications and opens the related portal screens.
import { BackIconButton, StatusBadge } from "@busbox/ui";
import { AlertTriangle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import stopIcon from "../assets/support/stop.svg";
import complaintIcon from "../assets/support/complaint.svg";
import complaintUnreadIcon from "../assets/support/complaint-unread.svg";
import hubIcon from "../assets/support/hub-unread.svg";
import deliveryIcon from "../assets/support/delivery.svg";
import unreadIndicator from "../assets/support/unread.svg";
import readIndicator from "../assets/support/read.svg";
import type { ConductorNotification } from "../services/conductorSupportService";
import "./SupportPages.css";

const notificationDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric",
});
const notificationTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit",
});

/** Groups alerts by Sri Lanka calendar date and marks each one when opened. */
export function NotificationsPage({
  notifications, onRead, sample,
}: {
  notifications: ConductorNotification[];
  onRead: (id: string) => void | Promise<boolean>;
  sample?: boolean;
}) {
  const navigate = useNavigate();
  const grouped = new Map<string, ConductorNotification[]>();
  for (const notification of notifications) {
    const date = notificationDay.format(new Date(notification.occurredAt));
    const group = grouped.get(date) ?? [];
    group.push(notification);
    grouped.set(date, group);
  }
  const unreadCount = notifications.filter((notification) => notification.unread).length;

  return (
    <div className="support-page">
      {!sample && <BackIconButton className="support-mobile-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />}
      <section className="trip-card support-card notifications-card" aria-labelledby="notifications-title">
        <div className="trip-card-heading">
          <div>
            <h2 id="notifications-title">Recent notifications</h2>
            <p className="trip-muted">Recent trip &amp; parcel alerts</p>
          </div>
          <StatusBadge label={`${unreadCount} unread`} tone={unreadCount ? "red" : "gray"} />
        </div>

        {!notifications.length && <p className="trip-muted">No notifications yet.</p>}
        {[...grouped].map(([date, group]) => (
          <section key={date} className="notification-group" aria-label={date}>
            <h3 className="trip-muted">{date}</h3>
            <ul>
              {group.map((notification) => (
                <li key={notification.id}>
                  <Link className="notification-row" data-unread={notification.unread} to={notification.to} onClick={async event => {
                    if (!notification.unread) return;
                    event.preventDefault();
                    if (await onRead(notification.id) !== false) navigate(notification.to);
                  }}>
                    <NotificationIcon notification={notification} />
                    <div className="notification-copy">
                      <p>{notification.title}</p>
                      <p className="trip-muted">{notification.detail}</p>
                    </div>
                    <div className="notification-metadata">
                      <time dateTime={notification.occurredAt}>{notificationTime.format(new Date(notification.occurredAt))}</time>
                      <span className="notification-indicator">
                        <img src={notification.unread ? unreadIndicator : readIndicator} alt={notification.unread ? "Unread" : ""} />
                      </span>
                      <span aria-hidden="true">→</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </div>
  );
}

/** Chooses the Figma icon for each notification category and read state. */
function NotificationIcon({ notification }: { notification: ConductorNotification }) {
  const { kind, unread } = notification;
  const icons = { stop: stopIcon, complaint: unread ? complaintUnreadIcon : complaintIcon, hub: hubIcon, delivery: deliveryIcon };

  return (
    <span className="notification-icon" aria-hidden="true">
      {kind === "breakdown" ? <AlertTriangle size={20} /> : <img src={icons[kind]} alt="" />}
    </span>
  );
}
