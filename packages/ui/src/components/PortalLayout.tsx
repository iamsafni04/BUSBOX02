// Shared light-theme portal layout shell with unified sidebar, top bar, and Customer Care pill.
import type { ReactNode } from "react";
import { AlertCircle, Bell } from "lucide-react";
import { PortalLogo } from "./PortalLogo";
import { CustomerCareButton } from "./CustomerCareButton";

/** Single navigation item displayed inside the light left sidebar. */
export interface SidebarNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

/** Quick action button displayed in the top bar (up to 3 role-specific actions). */
export interface TopbarQuickAction {
  id: string;
  label: string;
  icon?: ReactNode;
  primary?: boolean;
  onClick?: () => void;
}

interface PortalLayoutProps {
  /** Portal subtitle shown under the logo (e.g. "Admin Portal", "Hub Portal"). */
  portalName: string;
  /** Current page title displayed in the top bar. */
  pageTitle: string;
  /** Optional short breadcrumb or subtitle under the page title. */
  pageSubtitle?: string;
  /** Sidebar navigation entries owned by the portal. */
  navItems: SidebarNavItem[];
  /** Up to 3 role-specific quick actions shown beside Notification and Complaint icons. */
  quickActions?: TopbarQuickAction[];
  /** Signed-in user display name shown in the sidebar footer. */
  userName: string;
  /** Signed-in user role or hub caption shown under the user name. */
  userRole: string;
  /** Handlers for mandatory top-bar icons and floating Customer Care pill. */
  onNotificationsClick?: () => void;
  onComplaintsClick?: () => void;
  onCustomerCareClick?: () => void;
  /** Main page content rendered inside the light gray canvas. */
  children: ReactNode;
}

/**
 * Standard Light Red & White application shell shared by all 5 BusBox portals.
 */
export function PortalLayout({
  portalName,
  pageTitle,
  pageSubtitle,
  navItems,
  quickActions = [],
  userName,
  userRole,
  onNotificationsClick,
  onComplaintsClick,
  onCustomerCareClick,
  children,
}: PortalLayoutProps) {
  // Compute user initials for the clean red avatar circle in the sidebar footer.
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Strictly Light Sidebar matching finalized Figma design */}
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
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                item.active
                  ? "bg-[#FEF2F2] text-[#DC2626]"
                  : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
              }`}
            >
              <span className="inline-flex h-5 w-5 items-center justify-center shrink-0">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Signed-in operator footer */}
        <div className="border-t border-[#E5E7EB] p-4">
          <div className="flex items-center gap-3 rounded-xl bg-[#F8FAFC] p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-xs font-bold text-white">
              {initials || "BB"}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#111827]">
                {userName}
              </div>
              <div className="truncate text-xs text-[#6B7280]">{userRole}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column: Unified Top Bar + Page Canvas */}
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

          {/* Mandatory Notification + Complaint Icons + 3 Portal Quick Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {quickActions.slice(0, 3).map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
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
              title="Notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F8FAFC] text-[#111827] transition-colors hover:bg-gray-100 cursor-pointer"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#DC2626]" />
            </button>

            <button
              type="button"
              onClick={onComplaintsClick}
              aria-label="Complaints"
              title="Complaints"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] transition-colors hover:bg-red-100 cursor-pointer"
            >
              <AlertCircle className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-7 pb-24">{children}</main>
      </div>

      {/* Persistent Bottom-Right Customer Care Pill */}
      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}
