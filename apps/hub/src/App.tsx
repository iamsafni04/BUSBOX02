// Defines Hub Portal navigation and switches between login and authenticated routes.
import { lazy, Suspense, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Bell, Bus, LayoutDashboard, MapPin, MessageSquareWarning, Package, Phone, Send, Settings, X } from "lucide-react";
import { type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { HubPortalLayout } from "./components/HubPortalLayout";
import { DEFAULT_IDS, HUB_CONFIG } from "./constants/hubConfig";
import { authService, type HubUser } from "./services/hubApi";
import { HubLoginPage } from "./pages/HubLoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import type { BusItem } from "./pages/BusesPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage").then((module) => ({ default: module.DashboardPage })));
const ReceivedParcelsPage = lazy(() => import("./pages/ReceivedParcelsPage").then((module) => ({ default: module.ReceivedParcelsPage })));
const SentParcelsPage = lazy(() => import("./pages/SentParcelsPage").then((module) => ({ default: module.SentParcelsPage })));
const BusesPage = lazy(() => import("./pages/BusesPage").then((module) => ({ default: module.BusesPage })));
const ComplaintsPage = lazy(() => import("./pages/ComplaintsPage").then((module) => ({ default: module.ComplaintsPage })));
const ReportComplaintPage = lazy(() => import("./pages/ReportComplaintPage").then((module) => ({ default: module.ReportComplaintPage })));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage").then((module) => ({ default: module.NotificationsPage })));
const ParcelTrackingPage = lazy(() => import("./pages/ParcelTrackingPage").then((module) => ({ default: module.ParcelTrackingPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((module) => ({ default: module.SettingsPage })));
const ProfilePage = lazy(() => import("./pages/ProfilePage").then((module) => ({ default: module.ProfilePage })));
const ParcelDetailsPage = lazy(() => import("./pages/ParcelDetailsPage").then((module) => ({ default: module.ParcelDetailsPage })));
const ReceiverCollectionPage = lazy(() => import("./pages/ReceiverCollectionPage").then((module) => ({ default: module.ReceiverCollectionPage })));
const ConductorHandoverPage = lazy(() => import("./pages/ConductorHandoverPage").then((module) => ({ default: module.ConductorHandoverPage })));
const IncomingBusDetailsPage = lazy(() => import("./pages/IncomingBusDetailsPage").then((module) => ({ default: module.IncomingBusDetailsPage })));
const OutgoingBusDetailsPage = lazy(() => import("./pages/OutgoingBusDetailsPage").then((module) => ({ default: module.OutgoingBusDetailsPage })));
const AssignedParcelRoutePage = lazy(() => import("./pages/AssignedParcelRoutePage").then((module) => ({ default: module.AssignedParcelRoutePage })));

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Hub Operations Dashboard", subtitle: "Hub Portal / Dashboard" },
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

// Keeps route-specific navigation and selected parcel context in the authenticated portal.
function HubPortalRoutes({
  user,
  onOpenCare,
  onSignOut,
  isSigningOut,
  signOutError,
}: {
  user: HubUser;
  onOpenCare: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
  signOutError: string | null;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  // Remember which navigation groups are open in the sidebar.
  const [openReceived, setOpenReceived] = useState(true);
  const [openSent, setOpenSent] = useState(true);
  // Preserve the selected parcel context while navigating to detail screens.
  const [detailSource, setDetailSource] = useState<"customer" | "conductor">("customer");
  const [selectedParcelId, setSelectedParcelId] = useState<string>(DEFAULT_IDS.parcelId);
  const [selectedBus, setSelectedBus] = useState<BusItem | null>(null);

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
    { id: "receive", label: "+ Receive", icon: <Package className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate("/parcels/received/customer") },
  ];

  return (
    <HubPortalLayout
      portalName={HUB_CONFIG.portalName}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      navItems={navItems}
      quickActions={quickActions}
      userName={user.name}
      userRole={user.hubName}
      onProfileClick={() => navigate("/profile")}
      onSignOut={onSignOut}
      isSigningOut={isSigningOut}
      signOutError={signOutError}
      onNotificationsClick={() => navigate("/notifications")}
      onComplaintsClick={() => navigate("/complaints")}
      onCustomerCareClick={onOpenCare}
    >
      <Suspense
        fallback={
          <div role="status" className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm text-[#6B7280]">
            Loading page...
          </div>
        }
      >
        <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <DashboardPage
              hubName={user.hubName}
              hubCode={user.hubCode}
              onNavigate={(p) => navigate(p)}
              onFindParcel={(id) => {
                setSelectedParcelId(id);
                setDetailSource("customer");
                navigate("/parcels/details");
              }}
            />
          }
        />
        <Route
          path="/parcels/received/customer"
          element={
            <ReceivedParcelsPage
              mode="customer"
              hubName={user.hubName}
              hubId={user.hubId}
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
              hubName={user.hubName}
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
        <Route
          path="/parcels/handover"
          element={
            <ConductorHandoverPage
              parcelId={selectedParcelId}
              onBack={() => navigate("/parcels/sent/conductor")}
            />
          }
        />
        <Route
          path="/parcels/route"
          element={
            <AssignedParcelRoutePage
              parcelId={selectedParcelId}
              onBack={() => navigate("/parcels/details")}
            />
          }
        />
        <Route
          path="/buses/incoming"
          element={
            <BusesPage
              mode="incoming"
              onOpenDetails={(bus) => {
                setSelectedBus(bus);
                navigate("/buses/incoming/details");
              }}
            />
          }
        />
        <Route
          path="/buses/incoming/details"
          element={
            <IncomingBusDetailsPage
              busNumber={selectedBus?.busNumber}
              tripRoute={selectedBus?.route}
              tripTime={selectedBus?.time}
              conductor={selectedBus?.conductor}
              tripStatus={selectedBus?.status}
              onBack={() => navigate("/buses/incoming")}
            />
          }
        />
        <Route
          path="/buses/outgoing"
          element={
            <BusesPage
              mode="outgoing"
              onOpenDetails={(bus) => {
                setSelectedBus(bus);
                navigate("/buses/outgoing/details");
              }}
            />
          }
        />
        <Route
          path="/buses/outgoing/details"
          element={
            <OutgoingBusDetailsPage
              busNumber={selectedBus?.busNumber}
              tripRoute={selectedBus?.route}
              tripTime={selectedBus?.time}
              conductor={selectedBus?.conductor}
              tripStatus={selectedBus?.status}
              onBack={() => navigate("/buses/outgoing")}
            />
          }
        />
        <Route path="/complaints" element={<ComplaintsPage onReportComplaint={() => navigate("/complaints/report")} />} />
        <Route path="/complaints/report" element={<ReportComplaintPage onBack={() => navigate("/complaints")} />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage user={user} />} />
        <Route path="/settings" element={<SettingsPage user={user} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      
        </Routes>
      </Suspense>
    </HubPortalLayout>
  );
}

// Selects the login or authenticated portal and controls the customer-care panel.
export function App() {
  // The user state decides whether to show login or the Hub portal.
  const [currentUser, setCurrentUser] = useState<HubUser | null>(null);
  // Track the support panel and any sign-out request feedback.
  const [careOpen, setCareOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const handleSignOut = async () => {
    setSignOutError(null);
    setIsSigningOut(true);
    try {
      await authService.signOut();
      setCurrentUser(null);
      setCareOpen(false);
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Unable to sign out.");
    } finally {
      setIsSigningOut(false);
    }
  };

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
        <HubPortalRoutes
          user={currentUser}
          onOpenCare={() => setCareOpen(true)}
          onSignOut={handleSignOut}
          isSigningOut={isSigningOut}
          signOutError={signOutError}
        />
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
