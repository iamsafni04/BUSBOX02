// Starter shell for the BusBox Hub Management Portal (owned by Amna).
import { Bus, LayoutDashboard, MapPin, Package, QrCode, Send, Settings } from "lucide-react";
import { KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";

/**
 * Root Hub Management starter shell wired to the shared Light Red & White design system.
 */
export function App() {
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "receive", label: "Receive Parcel", icon: <QrCode className="h-5 w-5" /> },
    { id: "received", label: "Received Parcels", icon: <Package className="h-5 w-5" /> },
    { id: "sent", label: "Sent Parcels", icon: <Send className="h-5 w-5" /> },
    { id: "incoming", label: "Incoming Buses", icon: <Bus className="h-5 w-5" /> },
    { id: "outgoing", label: "Outgoing Buses", icon: <Bus className="h-5 w-5" /> },
    { id: "tracking", label: "Parcel Tracking", icon: <MapPin className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "qr", label: "Receive & QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true },
    { id: "dispatch", label: "Dispatch Bus", icon: <Bus className="h-3.5 w-3.5" /> },
    { id: "track", label: "Track Parcel", icon: <MapPin className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Hub Portal"
      pageTitle="Hub Operator Dashboard"
      pageSubtitle="Starter shell ready for Amna's Hub Management screens"
      navItems={navItems}
      quickActions={quickActions}
      userName="Amna"
      userRole="Colombo Central Hub (CMB-01)"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Parcels at Hub" value={48} helper="Ready for QR & dispatch" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Incoming Buses" value={6} helper="Next arrival: SP-8820" icon={<Bus className="h-5 w-5" />} />
        <KpiCard label="Outgoing Buses" value={5} helper="Next departure: CP-3310" icon={<Send className="h-5 w-5" />} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm text-[#6B7280]">
        Build Hub Login, Receive Parcel + QR Print, Received/Sent Parcels, and Incoming/Outgoing Buses inside <code>apps/hub/src/</code>.
      </div>
    </PortalLayout>
  );
}
