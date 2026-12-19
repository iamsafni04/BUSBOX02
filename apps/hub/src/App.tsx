import { useState } from "react";
import { Bus, LayoutDashboard, MapPin, Package, QrCode, Send, Settings } from "lucide-react";
import { KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { HubLoginPage } from "./pages/HubLoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { DashboardPage } from "./pages/DashboardPage";

export function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authView, setAuthView] = useState<"login" | "forgot">("login");

  if (!isLoggedIn) {
    if (authView === "forgot") {
      return <ForgotPasswordPage onBackToLogin={() => setAuthView("login")} />;
    }
    return (
      <HubLoginPage
        onLoginSuccess={() => setIsLoggedIn(true)}
        onForgotPassword={() => setAuthView("forgot")}
      />
    );
  }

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
    { id: "dispatch", label: "Dispatch", icon: <Bus className="h-3.5 w-3.5" /> },
    { id: "receive", label: "+ Receive", icon: <Package className="h-3.5 w-3.5" />, primary: true },
  ];

  return (
    <PortalLayout
      portalName="Hub Portal"
      pageTitle="Hub Operations Dashboard"
      pageSubtitle="Hub Portal / Dashboard"
      navItems={navItems}
      quickActions={quickActions}
      userName="Amna"
      userRole="Colombo Central Hub (CMB-01)"
    >
      <DashboardPage />
    </PortalLayout>
  );
}
