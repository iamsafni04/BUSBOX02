// Routes the Conductor Portal and shares demo pickup receipts across its pages.
import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, BusFront, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { AssignedTripStopsPage } from "./pages/AssignedTripStopsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { OnboardParcelsPage, OnboardParcelValuePage } from "./pages/OnboardPages";
import { ReceiveByCustomerPage } from "./pages/ReceiveByCustomerPage";
import { ReceiveByHubPage } from "./pages/ReceiveByHubPage";
import { SignInPage } from "./pages/SignInPage";
import receiveCustomerIcon from "./assets/receive/customer.svg";
import onboardActiveIcon from "./assets/onboard/nav-active.svg";
import { getAssignedTrip, type AssignedTrip } from "./services/assignedTripService";
import { loadCustomerPickups, recordCustomerPickup, saveCustomerPickups } from "./services/customerParcelService";
import { confirmHubBatch, getHubBatch, hubBatch, loadHubBatchReceipt, saveHubBatchReceipt } from "./services/hubBatchService";
import { getOnboardParcels } from "./services/onboardParcelService";
import { clearDemoSession, hasDemoSession, startDemoSession } from "./services/demoAuth";
import "./pages/TripPages.css";

/** Routes to the dashboard only during an active development preview. */
export function App() {
  // Read the stored demo session once so refreshing a signed-in tab keeps it open.
  const [signedIn, setSignedIn] = useState(hasDemoSession);
  const [pickups, setPickups] = useState(loadCustomerPickups);
  const [hubReceipt, setHubReceipt] = useState(loadHubBatchReceipt);
  const batch = getHubBatch(hubReceipt);
  const parcels = getOnboardParcels(pickups, batch.received);
  const trip = getAssignedTrip(parcels);

  // Keep confirmed customer pickups and hub batches when the conductor refreshes this tab.
  useEffect(() => {
    if (signedIn) {
      saveCustomerPickups(pickups);
      if (hubReceipt) saveHubBatchReceipt(hubReceipt);
    }
  }, [hubReceipt, pickups, signedIn]);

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

  /** Accepts a complete hub batch once and updates the dashboard through the shared trip. */
  function handleConfirmHubBatch(scanned: readonly string[]) {
    const receivedAt = new Date().toISOString();
    setHubReceipt((current) => current ?? confirmHubBatch(scanned, receivedAt));
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/sign-in"
          element={signedIn ? <Navigate replace to="/dashboard" /> : <SignInPage onSignIn={handleSignIn} />}
        />
        <Route element={signedIn ? <ConductorLayout trip={trip} onSignOut={handleSignOut} /> : <Navigate replace to="/sign-in" />}>
          <Route path="/dashboard" element={<DashboardPage trip={trip} />} />
          <Route path="/trip/stops" element={<AssignedTripStopsPage trip={trip} />} />
          <Route path="/receive/customer" element={<ReceiveByCustomerPage pickups={pickups} onReceive={handleReceive} />} />
          <Route path="/receive/hub" element={<ReceiveByHubPage trip={trip} batch={batch} onConfirm={handleConfirmHubBatch} />} />
          <Route path="/onboard" element={<OnboardParcelsPage trip={trip} parcels={parcels} />} />
          <Route path="/onboard/value" element={<OnboardParcelValuePage trip={trip} parcels={parcels} />} />
        </Route>
        <Route path="*" element={<Navigate replace to={signedIn ? "/dashboard" : "/sign-in"} />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Reuses the portal chrome and gives stops a full-width schedule. */
function ConductorLayout({ trip, onSignOut }: { trip: AssignedTrip; onSignOut: () => void }) {
  const isDashboard = Boolean(useMatch("/dashboard"));
  const isStopsPage = Boolean(useMatch("/trip/stops"));
  const isCustomerReceive = Boolean(useMatch("/receive/customer"));
  const isHubReceive = Boolean(useMatch("/receive/hub"));
  const isReceivePage = isCustomerReceive || isHubReceive;
  const isOnboardPage = Boolean(useMatch("/onboard"));
  const isParcelValuePage = Boolean(useMatch("/onboard/value"));
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState({ title: "", message: "" });

  /** Lets the user know when a visible portal section is still pending. */
  function showNotice(title: string, message = "This feature is unavailable in the current demo.") {
    setNotice({ title, message });
    dialog.current?.showModal();
  }

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard />, active: isDashboard || isParcelValuePage, onClick: () => navigate("/dashboard") },
    { id: "receive", label: "Receive", icon: <Package />, onClick: () => navigate("/receive/customer") },
    ...(isReceivePage ? [
      { id: "receive-customer", label: "Receive by customer", icon: <img src={receiveCustomerIcon} alt="" />, active: isCustomerReceive, onClick: () => navigate("/receive/customer") },
      { id: "receive-hub", label: "Receive by hub", icon: isHubReceive ? <img src={receiveCustomerIcon} alt="" /> : <Package />, active: isHubReceive, onClick: () => navigate("/receive/hub") },
    ] : []),
    { id: "onboard", label: "Onboard", icon: isOnboardPage ? <img src={onboardActiveIcon} alt="" /> : <BusFront />, active: isOnboardPage, onClick: () => navigate("/onboard") },
    { id: "dispatch", label: "Dispatch", icon: <ArrowRight />, onClick: () => showNotice("Dispatch") },
    { id: "delivered", label: "Delivered", icon: <CheckCircle2 />, onClick: () => showNotice("Delivered") },
    { id: "revenue", label: "Revenue", icon: <Wallet />, onClick: () => showNotice("Revenue") },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle />, onClick: () => showNotice("Breakdown") },
    { id: "settings", label: "Settings", icon: <Settings />, onClick: () => showNotice("Settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "pickup", label: "Pickup", icon: <Package className="h-3.5 w-3.5" />, onClick: () => navigate("/receive/customer") },
    { id: "dispatch", label: "Dispatch", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => showNotice("Dispatch") },
    { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate(isHubReceive ? "/receive/hub?scan=1" : "/receive/customer?scan=1") },
  ];

  const { busRegistration, title: tripTitle } = trip;
  let pageTitle = "Dashboard Overview";
  if (isHubReceive) pageTitle = "Receive by Hub";
  else if (isCustomerReceive) pageTitle = "Receive By Customer";
  else if (isStopsPage) pageTitle = "Assigned Trip Stops Details";
  else if (isOnboardPage) pageTitle = "Onboard Details";
  else if (isParcelValuePage) pageTitle = "On-board Parcel Value";
  const pageSubtitle = isHubReceive ? `${hubBatch.sourceHub} · ${busRegistration} · ${tripTitle}`
    : isCustomerReceive ? `${busRegistration} · Receive parcels`
    : isOnboardPage ? "Onboard load & free slots" : "Conductor Portal";
  const pageClass = isReceivePage ? " conductor-trip-shell--receive" : isStopsPage ? " conductor-trip-shell--stops" : "";

  return (
    <div className={`conductor-trip-shell${pageClass}`}>
      <PortalLayout
        portalName="Conductor Portal"
        pageTitle={pageTitle}
        pageSubtitle={pageSubtitle}
        navItems={navItems}
        quickActions={quickActions}
        userName="Hamza"
        userRole="Conductor"
        onNotificationsClick={() => showNotice("Notifications")}
        onComplaintsClick={() => showNotice("Complaints")}
        onCustomerCareClick={() => showNotice("Customer Care", "For help, contact your BusBox account administrator.")}
      >
        <Outlet />
        {isDashboard && <Button type="button" variant="ghost" className="mt-4" onClick={onSignOut}>Sign out</Button>}
        <dialog ref={dialog} className="trip-notice" aria-labelledby="trip-notice-title">
          <h2 id="trip-notice-title">{notice.title}</h2>
          <p>{notice.message}</p>
          <form method="dialog"><Button type="submit" variant="outline">Close</Button></form>
        </dialog>
      </PortalLayout>
    </div>
  );
}
