// Starter shell for the BusBox Customer & Live Tracking Portal (owned by Zuha / Maryam).
import { LayoutDashboard, MapPin, Package, Plus, Printer, User } from "lucide-react";
import { KpiCard, LiveBusMarker, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";

/**
 * Root Customer Portal starter shell wired to the shared Light Red & White design system.
 */
export function App() {
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "new-booking", label: "New Booking", icon: <Plus className="h-5 w-5" /> },
    { id: "my-parcels", label: "My Parcels", icon: <Package className="h-5 w-5" /> },
    { id: "live-tracking", label: "Live Tracking", icon: <MapPin className="h-5 w-5" /> },
    { id: "profile", label: "Profile", icon: <User className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "book", label: "New Booking", icon: <Plus className="h-3.5 w-3.5" />, primary: true },
    { id: "track", label: "Track Parcel", icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: "label", label: "Box Label", icon: <Printer className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Customer Portal"
      pageTitle="Customer Home Dashboard"
      pageSubtitle="Starter shell ready for Zuha's Customer & Live Tracking screens"
      navItems={navItems}
      quickActions={quickActions}
      userName="Zuha Maryam"
      userRole="B2B Business Customer"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Active Shipments" value={4} helper="Moratuwa → Jaffna corridor" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="In Transit" value={2} helper="Live GPS bus active" icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Delivered" value={28} helper="OTP confirmed handovers" icon={<User className="h-5 w-5" />} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <LiveBusMarker direction="East" label="BBX-2026-8412 · Bus NP-GA-2104" />
        <p className="mt-3 text-sm text-[#6B7280]">
          Build Customer Login, Sign-Up, Booking Wizard, My Parcels, and Live Tracking inside <code>apps/customer/src/</code>.
        </p>
      </div>
    </PortalLayout>
  );
}
