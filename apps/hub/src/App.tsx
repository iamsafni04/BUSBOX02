// Root BusBox Hub Management Portal wiring live Hub Operator profile, assigned hub, real QR intake, and OpenStreetMap routes.
import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Bell, Bus, LayoutDashboard, MapPin, MessageSquareWarning, Package, Phone, QrCode, Send, Settings, X } from "lucide-react";
import { type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { HubPortalLayout } from "./components/HubPortalLayout";
import { DEFAULT_IDS, HUB_CONFIG } from "./constants/hubConfig";
import { hubApi, type HubUser } from "./services/hubApi";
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

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Hub Operations Dashboard", subtitle: "Hub Portal / Dashboard" },
  "/parcels/accept": { title: "Accept Parcel", subtitle: "Hub Portal / Incoming / Accept Parcel" },
  "/parcels/received/customer": { title: "Customer Drop-offs", subtitle: "Hub Portal / Incoming Parcels / Customer Drop-offs" },
  "/parcels/received/conductor": { title: "Conductor Handovers", subtitle: "Hub Portal / Incoming Parcels / Conductor Handovers" },
  "/parcels/sent/receiver": { title: "Receiver Collection", subtitle: "Hub Portal / Outgoing Parcels / Receiver Collection" },
  "/parcels/sent/conductor": { title: "Bus Dispatches", subtitle: "Hub Portal / Outgoing Parcels / Bus Dispatches" },
  "/parcels/tracking": { title: "Track Parcel", subtitle: "Hub Portal / Track Parcel" },
  "/parcels/details": { title: "Parcel Details", subtitle: "Hub Portal / Parcels / Parcel Details" },
  "/parcels/collection": { title: "Receiver Collection — Ready", subtitle: "Hub Portal / Parcels / Receiver Collection" },
  "/parcels/handover": { title: "Conductor Handover — Received", subtitle: "Hub Portal / Parcels / Conductor Handover" },
  "/parcels/route": { title: "Assigned Parcel Route", subtitle: "Hub Portal / Parcels / Assigned Parcel Route" },
  "/buses/incoming": { title: "Incoming Buses", subtitle: "Hub Portal / Bus Management / Incoming Buses" },
  "/buses/incoming/details": { title: "Incoming Bus Details", subtitle: "Hub Portal / Bus Management / Incoming Details" },
  "/buses/outgoing": { title: "Outgoing Buses", subtitle: "Hub Portal / Bus Management / Outgoing Buses" },
  "/buses/outgoing/details": { title: "Outgoing Bus Details", subtitle: "Hub Portal / Bus Management / Outgoing Details" },
  "/complaints": { title: "Support & Issues", subtitle: "Hub Portal / Support & Issues" },
  "/complaints/report": { title: "Report a Complaint", subtitle: "Hub Portal / Support / Report a Complaint" },
  "/notifications": { title: "Notifications", subtitle: "Hub Portal / Notifications" },
  "/profile": { title: "Profile", subtitle: "Hub Portal / Profile" },
  "/settings": { title: "Settings", subtitle: "Hub Portal / Settings" },
};

function HubPortalRoutes({
  currentUser,
  onOpenCare,
}: {
  currentUser: HubUser;
  onOpenCare: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [openReceived, setOpenReceived] = useState(true);
  const [openSent, setOpenSent] = useState(true);
  const [detailSource, setDetailSource] = useState<"customer" | "conductor">("customer");
  const [selectedParcelId, setSelectedParcelId] = useState<string>(DEFAULT_IDS.parcelId);

  const path = location.pathname;
  const meta = PAGE_META[path] ?? PAGE_META["/dashboard"];

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: path === "/dashboard", onClick: () => navigate("/dashboard") },
    {
      id: "received",
      label: openReceived ? "Incoming Parcels ▾" : "Incoming Parcels ▸",
      icon: <Package className="h-5 w-5" />,
      active: path.startsWith("/parcels/received"),
      onClick: () => setOpenReceived(!openReceived),
    },
    ...(openReceived
      ? [
          { id: "received-customer", label: "   Customer Drop-offs", icon: <span className="w-5" />, active: path === "/parcels/received/customer", onClick: () => navigate("/parcels/received/customer") },
          { id: "received-conductor", label: "   Conductor Handovers", icon: <span className="w-5" />, active: path === "/parcels/received/conductor", onClick: () => navigate("/parcels/received/conductor") },
        ]
      : []),
    { id: "receive", label: "Accept Parcel", icon: <QrCode className="h-5 w-5" />, active: path === "/parcels/accept", onClick: () => navigate("/parcels/accept") },
    {
      id: "sent",
      label: openSent ? "Outgoing Parcels ▾" : "Outgoing Parcels ▸",
      icon: <Send className="h-5 w-5" />,
      active: path.startsWith("/parcels/sent"),
      onClick: () => setOpenSent(!openSent),
    },
    ...(openSent
      ? [
          { id: "sent-receiver", label: "   Receiver Collection", icon: <span className="w-5" />, active: path === "/parcels/sent/receiver", onClick: () => navigate("/parcels/sent/receiver") },
          { id: "sent-conductor", label: "   Bus Dispatches", icon: <span className="w-5" />, active: path === "/parcels/sent/conductor", onClick: () => navigate("/parcels/sent/conductor") },
        ]
      : []),
    { id: "incoming", label: "Incoming Buses", icon: <Bus className="h-5 w-5" />, active: path === "/buses/incoming", onClick: () => navigate("/buses/incoming") },
    { id: "outgoing", label: "Outgoing Buses", icon: <Bus className="h-5 w-5" />, active: path === "/buses/outgoing", onClick: () => navigate("/buses/outgoing") },
    { id: "tracking", label: "Track Parcel", icon: <MapPin className="h-5 w-5" />, active: path === "/parcels/tracking", onClick: () => navigate("/parcels/tracking") },
    { id: "complaints", label: "Support & Issues", icon: <MessageSquareWarning className="h-5 w-5" />, active: path === "/complaints", onClick: () => navigate("/complaints") },
    { id: "notifications", label: "Notifications", icon: <Bell className="h-5 w-5" />, active: path === "/notifications", onClick: () => navigate("/notifications") },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" />, active: path === "/settings", onClick: () => navigate("/settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "dispatch", label: "Dispatch", icon: <Bus className="h-3.5 w-3.5" />, onClick: () => navigate("/buses/outgoing") },
    { id: "receive", label: "+ Receive", icon: <Package className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate("/parcels/accept") },
  ];

  return (
    <HubPortalLayout
      portalName={HUB_CONFIG.portalName}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      navItems={navItems}
      quickActions={quickActions}
      userName={currentUser.name}
      userRole={`${currentUser.hubName} (${currentUser.hubCode})`}
      onProfileClick={() => navigate("/profile")}
      onNotificationsClick={() => navigate("/notifications")}
      onComplaintsClick={() => navigate("/complaints")}
      onCustomerCareClick={onOpenCare}
    >
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <DashboardPage
              hubName={currentUser.hubName}
              hubCode={currentUser.hubCode}
              onNavigate={(p) => navigate(p)}
              onFindParcel={(id) => {
                setSelectedParcelId(id);
                setDetailSource("customer");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route path="/parcels/accept" element={<ReceiveNewParcelPage />} />
        <Route
          path="/parcels/received/customer"
          element={
            <ReceivedParcelsPage
              mode="customer"
              hubName={currentUser.hubName}
              onViewDetails={(id) => {
                setSelectedParcelId(id);
                setDetailSource("customer");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route
          path="/parcels/received/conductor"
          element={
            <ReceivedParcelsPage
              mode="conductor"
              onViewDetails={(id) => {
                setSelectedParcelId(id);
                setDetailSource("conductor");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route
          path="/parcels/sent/receiver"
          element={
            <SentParcelsPage
              mode="receiver"
              hubName={currentUser.hubName}
              onVerifyOtp={(id) => {
                setSelectedParcelId(id);
                navigate("/parcels/collection");
              }}
              onViewDetails={(id) => {
                setSelectedParcelId(id);
                setDetailSource("customer");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route
          path="/parcels/sent/conductor"
          element={
            <SentParcelsPage
              mode="conductor"
              onViewDetails={(id) => {
                setSelectedParcelId(id);
                setDetailSource("conductor");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route path="/parcels/tracking" element={<ParcelTrackingPage />} />
        <Route
          path="/parcels/details"
          element={
            <ParcelDetailsPage
              parcelId={selectedParcelId}
              source={detailSource}
              onBack={() => navigate(detailSource === "conductor" ? "/parcels/received/conductor" : "/parcels/received/customer")}
              onViewRoute={() => navigate("/parcels/route")}
            />
          }
        />
        <Route
          path="/parcels/collection"
          element={
            <ReceiverCollectionPage
              parcelId={selectedParcelId}
              onBack={() => navigate("/parcels/sent/receiver")}
            />
          }
        />
        <Route path="/parcels/handover" element={<ConductorHandoverPage onBack={() => navigate("/parcels/sent/conductor")} />} />
        <Route path="/parcels/route" element={<AssignedParcelRoutePage parcelId={selectedParcelId} onBack={() => navigate("/parcels/details")} />} />
        <Route path="/buses/incoming" element={<BusesPage mode="incoming" />} />
        <Route path="/buses/incoming/details" element={<IncomingBusDetailsPage onBack={() => navigate("/buses/incoming")} />} />
        <Route path="/buses/outgoing" element={<BusesPage mode="outgoing" />} />
        <Route path="/buses/outgoing/details" element={<OutgoingBusDetailsPage onBack={() => navigate("/buses/outgoing")} />} />
        <Route path="/complaints" element={<ComplaintsPage onReportComplaint={() => navigate("/complaints/report")} />} />
        <Route path="/complaints/report" element={<ReportComplaintPage onBack={() => navigate("/complaints")} />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage user={currentUser} />} />
        <Route path="/settings" element={<SettingsPage user={currentUser} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </HubPortalLayout>
  );
}

export function App() {
  const [currentUser, setCurrentUser] = useState<HubUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [careOpen, setCareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    hubApi
      .getCurrentUser()
      .then((user) => {
        if (active) {
          setCurrentUser(user);
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm font-semibold text-[#6B7280]">
        Verifying Hub Operator session...
      </div>
    );
  }

  return (
    <BrowserRouter>
      {!currentUser ? (
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage onBackToLogin={() => (window.location.href = "/login")} />} />
          <Route
            path="*"
            element={
              <HubLoginPage
                onLoginSuccess={(user) => setCurrentUser(user)}
                onForgotPassword={() => (window.location.href = "/forgot-password")}
              />
            }
          />
        </Routes>
      ) : (
        <HubPortalRoutes currentUser={currentUser} onOpenCare={() => setCareOpen(true)} />
      )}

      {careOpen && (
        <div className="fixed right-6 bottom-20 z-50 w-80 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">BusBox Customer Care</h3>
              <p className="text-xs text-emerald-600">Online · Avg reply under 2 mins</p>
            </div>
            <button
              type="button"
              onClick={() => setCareOpen(false)}
              className="cursor-pointer rounded-lg p-1 text-[#6B7280] hover:bg-gray-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 space-y-3 text-xs text-[#6B7280]">
            <p className="rounded-xl bg-[#FEF2F2] p-3 text-[#111827]">
              Hi! Need help signing in or tracking a parcel? Call our 24/7 hotline below.
            </p>
            <div className="flex items-center gap-2 font-semibold text-[#DC2626]">
              <Phone className="h-4 w-4" />
              <span>{HUB_CONFIG.supportPhone}</span>
            </div>
          </div>
        </div>
      )}
    </BrowserRouter>
  );
}
