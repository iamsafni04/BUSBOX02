// Routes the Conductor Portal and shares demo pickup receipts across its pages.
import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, BusFront, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { AssignedTripStopsPage } from "./pages/AssignedTripStopsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ReceiveByCustomerPage } from "./pages/ReceiveByCustomerPage";
import { SignInPage } from "./pages/SignInPage";
import receiveCustomerIcon from "./assets/receive/customer.svg";
import { getAssignedTrip } from "./services/assignedTripService";
import { loadCustomerPickups, recordCustomerPickup, saveCustomerPickups } from "./services/customerParcelService";
import { clearDemoSession, hasDemoSession, startDemoSession } from "./services/demoAuth";
import "./pages/TripPages.css";

/** Routes to the dashboard only during an active development preview. */
export function App() {
  // Read the stored demo session once so refreshing a signed-in tab keeps it open.
  const [signedIn, setSignedIn] = useState(hasDemoSession);
  const [pickups, setPickups] = useState(loadCustomerPickups);
  const trip = getAssignedTrip(pickups.length);

  // Keep confirmed pickups when the conductor refreshes this tab.
  useEffect(() => {
    if (signedIn) saveCustomerPickups(pickups);
  }, [pickups, signedIn]);

  /** Keeps the current tab signed in and optionally remembers it across browser restarts. */
  function handleSignIn(remember: boolean) {
    if (startDemoSession(remember)) setSignedIn(true);
  }

  /** Clears the demo session and returns the user to the sign-in screen. */
  function handleSignOut() {
    clearDemoSession();
    setSignedIn(false);
  }

  /** Updates the shared receipt list so history and bus capacity stay in sync. */
  function handleReceive(bookingNumber: string) {
    const receivedAt = new Date().toISOString();
    setPickups((current) => recordCustomerPickup(current, bookingNumber, receivedAt));
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/sign-in"
          element={signedIn ? <Navigate replace to="/dashboard" /> : <SignInPage onSignIn={handleSignIn} />}
        />
        <Route element={signedIn ? <ConductorLayout onSignOut={handleSignOut} /> : <Navigate replace to="/sign-in" />}>
          <Route path="/dashboard" element={<DashboardPage trip={trip} />} />
          <Route path="/trip/stops" element={<AssignedTripStopsPage trip={trip} />} />
          <Route path="/receive/customer" element={<ReceiveByCustomerPage pickups={pickups} onReceive={handleReceive} />} />
        </Route>
        <Route path="*" element={<Navigate replace to={signedIn ? "/dashboard" : "/sign-in"} />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Reuses the portal chrome and gives stops a full-width schedule. */
function ConductorLayout({ onSignOut }: { onSignOut: () => void }) {
  const isStopsPage = Boolean(useMatch("/trip/stops"));
  const isReceivePage = Boolean(useMatch("/receive/customer"));
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState({ title: "", message: "" });

  /** Lets the user know when a visible portal section is still pending. */
  function showNotice(title: string, message = "This feature is unavailable in the current demo.") {
    setNotice({ title, message });
    dialog.current?.showModal();
  }

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard />, active: !isStopsPage && !isReceivePage, onClick: () => navigate("/dashboard") },
    { id: "receive", label: "Receive", icon: <Package />, onClick: () => navigate("/receive/customer") },
    ...(isReceivePage ? [
      { id: "receive-customer", label: "Receive by customer", icon: <img src={receiveCustomerIcon} alt="" />, active: true, onClick: () => navigate("/receive/customer") },
      { id: "receive-hub", label: "Receive by hub", icon: <Package />, onClick: () => showNotice("Receive by hub") },
    ] : []),
    { id: "onboard", label: "Onboard", icon: <BusFront />, onClick: () => showNotice("Onboard") },
    { id: "dispatch", label: "Dispatch", icon: <ArrowRight />, onClick: () => showNotice("Dispatch") },
    { id: "delivered", label: "Delivered", icon: <CheckCircle2 />, onClick: () => showNotice("Delivered") },
    { id: "revenue", label: "Revenue", icon: <Wallet />, onClick: () => showNotice("Revenue") },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle />, onClick: () => showNotice("Breakdown") },
    { id: "settings", label: "Settings", icon: <Settings />, onClick: () => showNotice("Settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "pickup", label: "Pickup", icon: <Package className="h-3.5 w-3.5" />, onClick: () => navigate("/receive/customer") },
    { id: "dispatch", label: "Dispatch", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => showNotice("Dispatch") },
    { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate("/receive/customer?scan=1") },
  ];

  const pageTitle = isReceivePage ? "Receive By Customer" : isStopsPage ? "Assigned Trip Stops Details" : "Dashboard Overview";
  const pageClass = isReceivePage ? " conductor-trip-shell--receive" : isStopsPage ? " conductor-trip-shell--stops" : "";

  return (
    <div className={`conductor-trip-shell${pageClass}`}>
      <PortalLayout
        portalName="Conductor Portal"
        pageTitle={pageTitle}
        pageSubtitle={isReceivePage ? `${getAssignedTrip().busRegistration} · Receive parcels` : "Conductor Portal"}
        navItems={navItems}
        quickActions={quickActions}
        userName="Hamza"
        userRole="Conductor"
        onNotificationsClick={() => showNotice("Notifications")}
        onComplaintsClick={() => showNotice("Complaints")}
        onCustomerCareClick={() => showNotice("Customer Care", "For help, contact your BusBox account administrator.")}
      >
        <Outlet />
        {!isStopsPage && !isReceivePage && <Button type="button" variant="ghost" className="mt-4" onClick={onSignOut}>Sign out</Button>}
        <dialog ref={dialog} className="trip-notice" aria-labelledby="trip-notice-title">
          <h2 id="trip-notice-title">{notice.title}</h2>
          <p>{notice.message}</p>
          <form method="dialog"><Button type="submit" variant="outline">Close</Button></form>
        </dialog>
      </PortalLayout>
    </div>
  );
}
