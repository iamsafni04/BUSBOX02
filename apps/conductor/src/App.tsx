// Starter shell for the BusBox Conductor Portal (owned by Hamsa / Hamza).
import { AlertTriangle, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";

/**
 * Root Conductor Portal starter shell wired to the shared Light Red & White design system.
 */
export function App() {
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "receive", label: "Receive Parcels", icon: <QrCode className="h-5 w-5" /> },
    { id: "dispatch", label: "Dispatch & OTP", icon: <CheckCircle2 className="h-5 w-5" /> },
    { id: "onboard", label: "Onboard", icon: <Package className="h-5 w-5" /> },
    { id: "revenue", label: "Revenue", icon: <Wallet className="h-5 w-5" /> },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true },
    { id: "otp", label: "Verify OTP", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Conductor Portal"
      pageTitle="Conductor Dashboard"
      pageSubtitle="Starter shell ready for Hamsa's Conductor Portal screens"
      navItems={navItems}
      quickActions={quickActions}
      userName="Hamsa"
      userRole="Bus WP-ND-4521 · Colombo → Batticaloa"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Onboard Parcels" value={24} helper="Verified QR custody" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Delivered Today" value={14} helper="OTP & Bill QR verified" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiCard label="Trip Revenue" value="LKR 18,400" helper="Commission + COD summary" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm text-[#6B7280]">
        Build Conductor Sign-In, Receive (Customer/Hub), Dispatch (OTP & Bill QR), Onboard, Revenue, and Breakdown screens inside <code>apps/conductor/src/</code>.
      </div>
    </PortalLayout>
  );
}
