// Shared light-theme sidebar and top bar shell for all logged-in Customer Portal pages.
import type { ReactNode } from "react";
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
} from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import { CUSTOMER_PROFILE } from "../services/customerData";

type Props = {
  title: string;
  subtitle?: string;
  showCustomerBadge?: boolean;
  children: ReactNode;
  onCustomerCareClick?: () => void;
};

const menuItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { path: "/new-booking", label: "New Booking", icon: PlusCircle },
  { path: "/my-parcels", label: "My Parcels", icon: Package },
  { path: "/live-tracking", label: "Live Tracking", icon: MapPin },
  { path: "", label: "Saved Stops & Hubs", icon: Bookmark },
  { path: "", label: "History", icon: History },
  { path: "", label: "Complaints", icon: MessageSquareWarning },
];

export function CustomerPortalShell({
  title,
  subtitle,
  showCustomerBadge = false,
  children,
  onCustomerCareClick,
}: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const isProfilePage = location.pathname === "/profile";

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] text-[#111827]">
      {/* Left white sidebar */}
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
              const active = item.path !== "" && location.pathname === item.path;

              if (!item.path) {
                return (
                  <button
                    key={item.label}
                    type="button"
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              }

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

        {/* Bottom settings + clickable profile card */}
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
            <Link to="/profile" className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-xs font-bold text-white">
                {CUSTOMER_PROFILE.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#111827]">
                  {CUSTOMER_PROFILE.name}
                </p>
                <p className="truncate text-[11px] text-[#6B7280]">
                  {CUSTOMER_PROFILE.role}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => navigate("/login")}
              title="Sign out"
              className="cursor-pointer rounded-lg p-1.5 text-[#9CA3AF] hover:bg-gray-100 hover:text-[#DC2626]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main area: unified top bar + page content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-7 py-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold text-[#111827]">{title}</h1>
            {subtitle && (
              <p className="truncate text-xs text-[#6B7280]">{subtitle}</p>
            )}
          </div>

          {/* Mandatory Notification + Complaint icons + 3 Customer quick actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              title="Notifications"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#F9FAFB] text-[#111827] hover:bg-gray-100"
            >
              <Bell className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              title="Complaints"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
            >
              <AlertCircle className="h-4.5 w-4.5" />
            </button>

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

        <main className="flex-1 p-7 pb-24">{children}</main>
      </div>

      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}