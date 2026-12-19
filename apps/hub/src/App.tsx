import { useState } from "react";
import { Bell, Bus, LayoutDashboard, MapPin, MessageSquareWarning, Package, QrCode, Send, Settings, User } from "lucide-react";
import { KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { HubLoginPage } from "./pages/HubLoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ReceiveNewParcelPage } from "./pages/ReceiveNewParcelPage";
import { ReceivedParcelsPage } from "./pages/ReceivedParcelsPage";
import { SentParcelsPage } from "./pages/SentParcelsPage";
import { BusesPage } from "./pages/BusesPage";
import { ComplaintsPage } from "./pages/ComplaintsPage";
import { ReportComplaintPage } from "./pages/ReportComplaintPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ParcelTrackingPage } from "./pages/ParcelTrackingPage";
import { SettingsPage } from "./pages/SettingsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ParcelDetailsPage } from "./pages/ParcelDetailsPage";
import { ReceiverCollectionPage } from "./pages/ReceiverCollectionPage";
import { ConductorHandoverPage } from "./pages/ConductorHandoverPage";
import { IncomingBusDetailsPage } from "./pages/IncomingBusDetailsPage";
import { OutgoingBusDetailsPage } from "./pages/OutgoingBusDetailsPage";
import { AssignedParcelRoutePage } from "./pages/AssignedParcelRoutePage";

export function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authView, setAuthView] = useState<"login" | "forgot">("login");
  const [activePage, setActivePage] = useState<string>("dashboard");
  const [detailSource, setDetailSource] = useState<"customer" | "conductor">("customer");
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
    { id: "complaints", label: "Complaints", icon: <MessageSquareWarning className="h-5 w-5" />, active: activePage === "complaints", onClick: () => setActivePage("complaints") },
    { id: "notifications", label: "Notifications", icon: <Bell className="h-5 w-5" />, active: activePage === "notifications", onClick: () => setActivePage("notifications") },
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
      : activePage === "tracking"
      ? "Parcel Tracking"
      : activePage === "complaints"
      ? "Complaints"
      : activePage === "report-complaint"
      ? "Report a Complaint"
      : activePage === "notifications"
      ? "Notifications"
      : activePage === "profile"
      ? "Profile"
      : activePage === "settings"
      ? "Settings"
      : activePage === "parcel-details"
      ? "Parcel Details"
      : activePage === "receiver-collection"
      ? "Receiver Collection — Ready"
      : activePage === "conductor-handover"
      ? "Conductor Handover — Received"
      : activePage === "incoming-details"
      ? "Incoming Bus Details"
      : activePage === "outgoing-details"
      ? "Outgoing Bus Details"
      : activePage === "assigned-route"
      ? "Assigned Parcel Route"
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
      : activePage === "tracking"
      ? "Hub Portal / Parcels / Parcel Tracking"
      : activePage === "complaints"
      ? "Hub Portal / Support / Complaints"
      : activePage === "report-complaint"
      ? "Hub Portal / Support / Report a Complaint"
      : activePage === "notifications"
      ? "Hub Portal / Notifications"
      : activePage === "profile"
      ? "Hub Portal / Profile"
      : activePage === "settings"
      ? "Hub Portal / Settings"
      : activePage === "parcel-details"
      ? "Hub Portal / Parcels / Parcel Details"
      : activePage === "receiver-collection"
      ? "Hub Portal / Parcels / Receiver Collection"
      : activePage === "conductor-handover"
      ? "Hub Portal / Parcels / Conductor Handover"
      : activePage === "incoming-details"
      ? "Hub Portal / Bus Management / Incoming Details"
      : activePage === "outgoing-details"
      ? "Hub Portal / Bus Management / Outgoing Details"
      : activePage === "assigned-route"
      ? "Hub Portal / Parcels / Assigned Parcel Route"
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
        <ReceivedParcelsPage
          mode="customer"
          onViewDetails={() => {
            setDetailSource("customer");
            setActivePage("parcel-details");
          }}
        />
      ) : activePage === "received-conductor" ? (
        <ReceivedParcelsPage
          mode="conductor"
          onViewDetails={() => {
            setDetailSource("conductor");
            setActivePage("parcel-details");
          }}
        />
      ) : activePage === "sent-receiver" ? (
        <SentParcelsPage
          mode="receiver"
          onVerifyOtp={() => setActivePage("receiver-collection")}
          onViewDetails={() => {
            setDetailSource("customer");
            setActivePage("parcel-details");
          }}
        />
      ) : activePage === "sent-conductor" ? (
        <SentParcelsPage
          mode="conductor"
          onViewDetails={() => {
            setDetailSource("conductor");
            setActivePage("parcel-details");
          }}
        />
      ) : activePage === "incoming" ? (
        <BusesPage mode="incoming" />
      ) : activePage === "outgoing" ? (
        <BusesPage mode="outgoing" />
      ) : activePage === "tracking" ? (
        <ParcelTrackingPage />
      ) : activePage === "complaints" ? (
        <ComplaintsPage onReportComplaint={() => setActivePage("report-complaint")} />
      ) : activePage === "report-complaint" ? (
        <ReportComplaintPage onBack={() => setActivePage("complaints")} />
      ) : activePage === "notifications" ? (
        <NotificationsPage />
      ) : activePage === "profile" ? (
        <ProfilePage />
      ) : activePage === "settings" ? (
        <SettingsPage />
      ) : activePage === "parcel-details" ? (
        <ParcelDetailsPage
          source={detailSource}
          onBack={() => setActivePage(detailSource === "conductor" ? "received-conductor" : "received-customer")}
          onViewRoute={() => setActivePage("assigned-route")}
        />
      ) : activePage === "receiver-collection" ? (
        <ReceiverCollectionPage onBack={() => setActivePage("sent-receiver")} />
      ) : activePage === "conductor-handover" ? (
        <ConductorHandoverPage onBack={() => setActivePage("sent-conductor")} />
      ) : activePage === "incoming-details" ? (
        <IncomingBusDetailsPage onBack={() => setActivePage("incoming")} />
      ) : activePage === "outgoing-details" ? (
        <OutgoingBusDetailsPage onBack={() => setActivePage("outgoing")} />
      ) : activePage === "assigned-route" ? (
        <AssignedParcelRoutePage onBack={() => setActivePage("parcel-details")} />
      ) : (
        <DashboardPage />
      )}
    </PortalLayout>
  );
}
