// Starter shell for the BusBox Bus Management Portal (owned by Atheef).
import { Bus, CalendarClock, LayoutDashboard, MapPin, Plus, Route, Settings, Users, Wrench } from "lucide-react";
import { KpiCard, LiveBusMarker, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";

/**
 * Root Bus Management starter shell wired to the shared Light Red & White design system.
 */
export function App() {
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "buses", label: "Bus Management", icon: <Bus className="h-5 w-5" /> },
    { id: "schedules", label: "Schedules", icon: <CalendarClock className="h-5 w-5" /> },
    { id: "conductors", label: "Conductors", icon: <Users className="h-5 w-5" /> },
    { id: "routes", label: "Routes & Stops", icon: <Route className="h-5 w-5" /> },
    { id: "live-monitoring", label: "Live Monitoring", icon: <MapPin className="h-5 w-5" /> },
    { id: "maintenance", label: "Maintenance", icon: <Wrench className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "register-bus", label: "Register Bus", icon: <Plus className="h-3.5 w-3.5" />, primary: true },
    { id: "assign-trip", label: "Assign Trip", icon: <CalendarClock className="h-3.5 w-3.5" /> },
    { id: "live-map", label: "Live Fleet", icon: <MapPin className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Bus Management"
      pageTitle="Fleet Operator Dashboard"
      pageSubtitle="Starter shell ready for Atheef's Bus Management screens"
      navItems={navItems}
      quickActions={quickActions}
      userName="Atheef"
      userRole="Fleet Operations Manager"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Registered Buses" value={18} helper="14 available · 4 on duty" icon={<Bus className="h-5 w-5" />} />
        <KpiCard label="Active Routes" value={8} helper="Colombo, Kandy, Batticaloa, Jaffna, Galle" icon={<Route className="h-5 w-5" />} />
        <KpiCard label="Assigned Conductors" value={22} helper="0 schedule conflicts" icon={<Users className="h-5 w-5" />} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <LiveBusMarker direction="NE" label="WP-ND-4521 · Colombo → Batticaloa" />
        <p className="mt-3 text-sm text-[#6B7280]">
          Build Fleet Dashboard, Bus Registration, Schedules, Conductors, Trip Assignments, and Live Monitoring inside <code>apps/bus/src/</code>.
        </p>
      </div>
    </PortalLayout>
  );
}
