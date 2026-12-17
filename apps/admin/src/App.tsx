// Starter shell for the BusBox Admin Portal (owned by Ahamed) connected to shared UI & demo data.
import {
  AlertTriangle,
  Building2,
  Bus,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  MapPin,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import {
  KpiCard,
  LiveBusMarker,
  PortalLayout,
  StatusBadge,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";
import { DEMO_LIVE_BUSES, DEMO_PARCELS } from "@busbox/database";

/**
 * Root Admin Portal view showcasing the Light Red & White layout shell and live network snapshot.
 */
export function App() {
  // Navigation items aligned with the 14 finalized Admin Portal Figma screens.
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "hubs", label: "Hubs", icon: <Building2 className="h-5 w-5" /> },
    { id: "customers", label: "Customers & Ban", icon: <Users className="h-5 w-5" /> },
    { id: "roles", label: "Users & Roles", icon: <ShieldCheck className="h-5 w-5" /> },
    { id: "buses", label: "Buses & Routes", icon: <Bus className="h-5 w-5" /> },
    { id: "parcels", label: "Parcels", icon: <Package className="h-5 w-5" /> },
    { id: "payments", label: "Accounts & Payments", icon: <CreditCard className="h-5 w-5" /> },
    { id: "complaints", label: "Complaints & Accidents", icon: <AlertTriangle className="h-5 w-5" /> },
    { id: "pricing", label: "Pricing", icon: <Tag className="h-5 w-5" /> },
    { id: "live-map", label: "Live Map", icon: <MapPin className="h-5 w-5" /> },
    { id: "reports", label: "Reports", icon: <FileBarChart2 className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  // Three role-specific Admin quick actions beside Notification and Complaint icons.
  const quickActions: TopbarQuickAction[] = [
    { id: "add-hub", label: "Add Hub", icon: <Plus className="h-3.5 w-3.5" />, primary: true },
    { id: "add-route", label: "Add Route", icon: <Bus className="h-3.5 w-3.5" /> },
    { id: "create-role", label: "Create Role", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Admin Portal"
      pageTitle="Admin Home Dashboard"
      pageSubtitle="Live Sri Lanka inter-route network and parcel pipeline overview"
      navItems={navItems}
      quickActions={quickActions}
      userName="Ahamed"
      userRole="System Administrator"
    >
      {/* Five parcel pipeline KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Total Parcels" value={1482} helper="Across 5 regional hubs" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Created Today" value={164} helper="New B2B bookings" icon={<Plus className="h-5 w-5" />} />
        <KpiCard label="Picked Up" value={118} helper="Roadside & hub drop-off" icon={<Bus className="h-5 w-5" />} />
        <KpiCard label="In Transit" value={54} helper="3 active corridors" icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Delivered" value={1146} helper="98.4% OTP verified" icon={<ShieldCheck className="h-5 w-5" />} />
      </div>

      {/* Live Directional Bus Preview Card */}
      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Active Sri Lanka Corridor Buses</h2>
            <p className="text-xs text-[#6B7280]">
              Shared directional 3D bus markers ready for the full interactive Sri Lanka map.
            </p>
          </div>
          <StatusBadge label={`${DEMO_LIVE_BUSES.length} Live Buses`} tone="red" />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {DEMO_LIVE_BUSES.map((bus) => (
            <div
              key={bus.plateNumber}
              className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4"
            >
              <LiveBusMarker
                headingDeg={bus.headingDeg}
                label={`${bus.plateNumber} • ${bus.parcelCount}`}
              />
              <div className="text-sm font-bold text-[#111827]">{bus.routeName}</div>
              <div className="text-xs text-[#6B7280]">
                {bus.currentLocation} · Conductor: {bus.conductorName}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-[#E5E7EB] pt-4 text-xs text-[#6B7280]">
          Active demo parcels loaded from <code>@busbox/database</code>: {DEMO_PARCELS.length} records.
        </div>
      </div>
    </PortalLayout>
  );
}
