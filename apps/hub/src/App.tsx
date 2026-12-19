import { useState } from "react";
import { Bus, LayoutDashboard, MapPin, Package, QrCode, Send, Settings } from "lucide-react";
import { KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { HubLoginPage } from "./pages/HubLoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ReceiveNewParcelPage } from "./pages/ReceiveNewParcelPage";
import { ReceivedParcelsPage } from "./pages/ReceivedParcelsPage";
import { SentParcelsPage } from "./pages/SentParcelsPage";
import { BusesPage } from "./pages/BusesPage";

export function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authView, setAuthView] = useState<"login" | "forgot">("login");
  const [activePage, setActivePage] = useState<string>("dashboard");
  const [openReceived, setOpenReceived] = useState(true);
  const [openSent, setOpenSent] = useState(true);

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
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: activePage === "dashboard", onClick: () => setActivePage("dashboard") },
    {
      id: "received",
      label: openReceived ? "Received Parcels ▾" : "Received Parcels ▸",
      icon: <Package className="h-5 w-5" />,
      active: activePage === "received-customer" || activePage === "received-conductor",
      onClick: () => setOpenReceived(!openReceived),
    },
    ...(openReceived
      ? [
          { id: "received-customer", label: "   From Customer", icon: <span className="w-5" />, active: activePage === "received-customer", onClick: () => setActivePage("received-customer") },
          { id: "received-conductor", label: "   From Conductor", icon: <span className="w-5" />, active: activePage === "received-conductor", onClick: () => setActivePage("received-conductor") },
        ]
      : []),
    { id: "receive", label: "Receive New Parcel", icon: <QrCode className="h-5 w-5" />, active: activePage === "receive", onClick: () => setActivePage("receive") },
    {
      id: "sent",
      label: openSent ? "Sent Parcels ▾" : "Sent Parcels ▸",
      icon: <Send className="h-5 w-5" />,
      active: activePage === "sent-receiver" || activePage === "sent-conductor",
      onClick: () => setOpenSent(!openSent),
    },
    ...(openSent
      ? [
          { id: "sent-receiver", label: "   Dispatched to Receiver", icon: <span className="w-5" />, active: activePage === "sent-receiver", onClick: () => setActivePage("sent-receiver") },
          { id: "sent-conductor", label: "   Handed Over to Conductor", icon: <span className="w-5" />, active: activePage === "sent-conductor", onClick: () => setActivePage("sent-conductor") },
        ]
      : []),
    { id: "incoming", label: "Incoming Buses", icon: <Bus className="h-5 w-5" />, active: activePage === "incoming", onClick: () => setActivePage("incoming") },
    { id: "outgoing", label: "Outgoing Buses", icon: <Bus className="h-5 w-5" />, active: activePage === "outgoing", onClick: () => setActivePage("outgoing") },
    { id: "tracking", label: "Parcel Tracking", icon: <MapPin className="h-5 w-5" />, active: activePage === "tracking", onClick: () => setActivePage("tracking") },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" />, active: activePage === "settings", onClick: () => setActivePage("settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "dispatch", label: "Dispatch", icon: <Bus className="h-3.5 w-3.5" />, onClick: () => setActivePage("outgoing") },
    { id: "receive", label: "+ Receive", icon: <Package className="h-3.5 w-3.5" />, primary: true, onClick: () => setActivePage("receive") },
  ];

  const pageTitle =
    activePage === "receive"
      ? "Receive New Parcel"
      : activePage === "received-customer"
      ? "Received from Customer"
      : activePage === "received-conductor"
      ? "Received from Conductor"
      : activePage === "sent-receiver"
      ? "Dispatched to Receiver"
      : activePage === "sent-conductor"
      ? "Handed Over to Conductor"
      : activePage === "incoming"
      ? "Incoming Buses"
      : activePage === "outgoing"
      ? "Outgoing Buses"
      : "Hub Operations Dashboard";
  const pageSubtitle =
    activePage === "receive"
      ? "Hub Portal / Parcels / Receive New Parcel"
      : activePage === "received-customer"
      ? "Hub Portal / Parcels / Received from Customer"
      : activePage === "received-conductor"
      ? "Hub Portal / Parcels / Received from Conductor"
      : activePage === "sent-receiver"
      ? "Hub Portal / Parcels / Dispatched to Receiver"
      : activePage === "sent-conductor"
      ? "Hub Portal / Parcels / Handed Over to Conductor"
      : activePage === "incoming"
      ? "Hub Portal / Bus Management / Incoming Buses"
      : activePage === "outgoing"
      ? "Hub Portal / Bus Management / Outgoing Buses"
      : "Hub Portal / Dashboard";

  return (
    <PortalLayout
      portalName="Hub Portal"
      pageTitle={pageTitle}
      pageSubtitle={pageSubtitle}
      navItems={navItems}
      quickActions={quickActions}
      userName="Amna"
      userRole="Colombo Central Hub (CMB-01)"
    >
      {activePage === "receive" ? (
        <ReceiveNewParcelPage />
      ) : activePage === "received-customer" ? (
        <ReceivedParcelsPage mode="customer" />
      ) : activePage === "received-conductor" ? (
        <ReceivedParcelsPage mode="conductor" />
      ) : activePage === "sent-receiver" ? (
        <SentParcelsPage mode="receiver" />
      ) : activePage === "sent-conductor" ? (
        <SentParcelsPage mode="conductor" />
      ) : activePage === "incoming" ? (
        <BusesPage mode="incoming" />
      ) : activePage === "outgoing" ? (
        <BusesPage mode="outgoing" />
      ) : (
        <DashboardPage />
      )}
    </PortalLayout>
  );
}
