// Hub-local portal layout shell extending the shared BusBox Light Red & White design
// with a clickable sidebar bottom profile card that opens /profile.
import type { ReactNode } from "react";
import { AlertCircle, Bell, LogOut } from "lucide-react";
import {
  CustomerCareButton,
  PortalLogo,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";

interface HubPortalLayoutProps {
  portalName: string;
  pageTitle: string;
  pageSubtitle?: string;
  navItems: SidebarNavItem[];
  quickActions?: TopbarQuickAction[];
  userName: string;
  userRole: string;
  onProfileClick?: () => void;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  signOutError?: string | null;
  onNotificationsClick?: () => void;
  onComplaintsClick?: () => void;
  onCustomerCareClick?: () => void;
  children: ReactNode;
}

// Builds the shared Hub sidebar, top bar, page area, and customer-care button.
export function HubPortalLayout({
  portalName,
  pageTitle,
  pageSubtitle,
  navItems,
  quickActions = [],
  userName,
  userRole,
  onProfileClick,
  onSignOut,
  isSigningOut = false,
  signOutError,
  onNotificationsClick,
  onComplaintsClick,
  onCustomerCareClick,
  children,
}: HubPortalLayoutProps) {
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Light Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <PortalLogo subtitle={portalName} />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                item.active
                  ? "bg-[#FEF2F2] text-[#DC2626]"
                  : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
              }`}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Clickable signed-in operator footer */}
        <div className="border-t border-[#E5E7EB] p-4">
          <div className="flex items-center rounded-xl bg-[#F8FAFC] transition-colors hover:bg-[#FEF2F2]">
            <button
              type="button"
              onClick={onProfileClick}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-2.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-xs font-bold text-white">
                {initials || "BB"}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#111827]">
                  {userName}
                </div>
                <div className="truncate text-xs text-[#6B7280]">{userRole}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              title={isSigningOut ? "Signing out..." : "Sign out"}
              className="mr-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
          {signOutError && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
              {signOutError}
            </p>
          )}
        </div>
      </aside>

      {/* Main Column: Top Bar + Page Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-7 py-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold text-[#111827]">
              {pageTitle}
            </h1>
            {pageSubtitle ? (
              <p className="truncate text-xs font-medium text-[#6B7280]">
                {pageSubtitle}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {quickActions.slice(0, 3).map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  action.primary
                    ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                    : "bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
                }`}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={onNotificationsClick}
              aria-label="Notifications"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-gray-50 hover:text-[#111827]"
            >
              <Bell className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onComplaintsClick}
              aria-label="Complaints"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-gray-50 hover:text-[#111827]"
            >
              <AlertCircle className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-7">{children}</main>
      </div>

      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}
