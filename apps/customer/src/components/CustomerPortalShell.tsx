// Shared sidebar and top bar used on all logged-in Customer Portal pages.
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  Bookmark,
  Bus,
  History,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Package,
  Plus,
  PlusCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import { useAuth } from "../context/AuthContext";
import { getNotifications, subscribeToNotifications } from "../services/portalService";

type Props = {
  title: string;
  subtitle?: string;
  showCustomerBadge?: boolean;
  children: ReactNode;
  onCustomerCareClick?: () => void;
};

// Main menu links in the left sidebar.
const menuItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { path: "/new-booking", label: "New Booking", icon: PlusCircle },
  { path: "/my-parcels", label: "My Parcels", icon: Package },
  { path: "/live-tracking", label: "Live Tracking", icon: MapPin },
  { path: "/saved-stops", label: "Saved Stops & Hubs", icon: Bookmark },
  { path: "/history", label: "History", icon: History },
  { path: "/complaints", label: "Complaints", icon: MessageSquareWarning },
];

// Page wrapper with left sidebar, top bar, main content, and Customer Care button.
export function CustomerPortalShell({
  title,
  subtitle,
  showCustomerBadge = false,
  children,
  onCustomerCareClick,
}: Props) {
  // Check the current page URL to highlight the active link.
  const location = useLocation();
  const navigate = useNavigate();
  const { customer, signOut } = useAuth();
  const isProfilePage = location.pathname === "/profile";
  const isNotificationsPage = location.pathname === "/notifications";
  // Live unread notification count shown as a small red badge on the top-bar Bell icon.
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!customer) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    async function refreshUnread() {
      try {
        const list = await getNotifications(customer!.id);
        if (active) setUnreadCount(list.filter((n) => n.unread).length);
      } catch {
        // Keep previous count if offline.
      }
    }

    void refreshUnread();
    const unsubscribe = subscribeToNotifications(customer.id, () => {
      void refreshUnread();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [customer]);

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] text-[#111827]">
      {/* Left sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-[#E5E7EB] bg-white">
        <div className="flex items-center gap-2 px-5 py-5">
          <PortalLogo />
          {showCustomerBadge && (
            <span className="rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
              CUSTOMER
            </span>
          )}
        </div>

        <div className="flex-1 px-3 py-2">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
            Main Menu
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#FEF2F2] font-semibold text-[#DC2626]"
                      : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom settings, profile card, and logout button */}
        <div className="space-y-2 border-t border-[#F3F4F6] p-3">
          <Link
            to="/profile"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
          >
            <Settings className="h-4.5 w-4.5 shrink-0" />
            <span>Settings</span>
          </Link>

          <div
            className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${
              isProfilePage
                ? "border-[#FECACA] bg-[#FEF2F2]"
                : "border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]"
            }`}
          >
            <Link to={customer ? "/profile" : "/login"} className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-xs font-bold text-white">
                {customer ? customer.initials : "GT"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#111827]">
                  {customer ? customer.fullName : "Guest Receiver"}
                </p>
                <p className="truncate text-[11px] text-[#6B7280]">
                  {customer ? customer.roleLabel : "Sign in to manage parcels"}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              title={customer ? "Sign out" : "Go to login"}
              className="cursor-pointer rounded-lg p-1.5 text-[#9CA3AF] hover:bg-gray-100 hover:text-[#DC2626]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Right side: top header bar and page content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-7 py-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold text-[#111827]">{title}</h1>
            {subtitle && (
              <p className="truncate text-xs text-[#6B7280]">{subtitle}</p>
            )}
          </div>

          {/* Mandatory Notification & Complaint icons, Admin KYC verification badge, and quick actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            {customer ? (
              customer.verificationStatus === "VERIFIED" ? (
                <span
                  title="Verified by BusBox Admin"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Verified</span>
                </span>
              ) : customer.verificationStatus === "REJECTED" ? (
                <Link
                  to="/profile"
                  title="Verification rejected by Admin — review profile & KYC details"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 bg-[#FEF2F2] px-3 text-xs font-bold text-[#DC2626] hover:bg-red-100"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Unverified · Rejected</span>
                </Link>
              ) : (
                <Link
                  to="/profile"
                  title="Pending BusBox Admin KYC review — your account will be confirmed once approved"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>Unverified</span>
                </Link>
              )
            ) : null}

            <Link
              to="/notifications"
              title="Notifications"
              className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                isNotificationsPage
                  ? "bg-[#FEF2F2] text-[#DC2626]"
                  : "bg-[#F9FAFB] text-[#111827] hover:bg-gray-100"
              }`}
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/complaints"
              title="Complaints"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
            >
              <AlertCircle className="h-4.5 w-4.5" />
            </Link>

            <Link
              to="/live-tracking"
              title="Live Bus Tracking"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
            >
              <Bus className="h-4.5 w-4.5" />
            </Link>

            <Link
              to="/my-parcels"
              title="My Parcels"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
            >
              <Package className="h-4.5 w-4.5" />
            </Link>

            <Link
              to="/new-booking"
              className="flex h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              <Plus className="h-4 w-4" />
              <span>Book Parcel</span>
            </Link>
          </div>
        </header>

        {customer && customer.verificationStatus !== "VERIFIED" ? (
          <div
            className={`flex items-center justify-between gap-3 border-b px-7 py-2.5 text-xs font-medium ${
              customer.verificationStatus === "REJECTED"
                ? "border-red-200 bg-[#FEF2F2] text-[#B91C1C]"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                {customer.verificationStatus === "REJECTED"
                  ? "Your account verification was rejected by Admin. Please review your profile details or contact Customer Care."
                  : "Account Status: Unverified — BusBox Admin is reviewing your NIC / Business Registration details. Your account will be confirmed once approved."}
              </span>
            </div>
            <Link
              to="/profile"
              className="shrink-0 font-bold underline hover:opacity-80"
            >
              View Profile
            </Link>
          </div>
        ) : null}

        <main className="flex-1 p-7 pb-24">{children}</main>
      </div>

      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}