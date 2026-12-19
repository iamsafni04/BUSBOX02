// Routes the Conductor Portal and shares demo pickup receipts across its pages.
import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, BusFront, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { AssignedTripStopsPage } from "./pages/AssignedTripStopsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DeliveredHistoryPage } from "./pages/DeliveredHistoryPage";
import { DispatchByCustomerPage } from "./pages/DispatchByCustomerPage";
import { OnboardParcelsPage, OnboardParcelValuePage } from "./pages/OnboardPages";
import { ReceiveByCustomerPage } from "./pages/ReceiveByCustomerPage";
import { HubHandoverPage } from "./pages/HubHandoverPage";
import { RevenuePage, RevenueTransactionsPage } from "./pages/RevenuePages";
import { SignInPage } from "./pages/SignInPage";
import receiveCustomerIcon from "./assets/receive/customer.svg";
import onboardActiveIcon from "./assets/onboard/nav-active.svg";
import dispatchCustomerIcon from "./assets/dispatch/customer.svg";
import dispatchCustomerInactiveIcon from "./assets/dispatch/customer-inactive.svg";
import dispatchHubIcon from "./assets/dispatch/hub.svg";
import dispatchHubActiveIcon from "./assets/dispatch/hub-active.svg";
import deliveredActiveIcon from "./assets/delivered/nav-active.svg";
import revenueActiveIcon from "./assets/revenue/nav-active.svg";
import { getAssignedTrip, type AssignedTrip } from "./services/assignedTripService";
import { loadCustomerPickups, recordCustomerPickup, saveCustomerPickups } from "./services/customerParcelService";
import { confirmHubBatch, getHubBatch, hubBatch, loadHubBatchReceipt, saveHubBatchReceipt } from "./services/hubBatchService";
import { getOnboardParcels } from "./services/onboardParcelService";
import { getCompletedCustomerDispatches, getCustomerDispatchHistory, loadCustomerDispatches, recordCustomerDispatch, saveCustomerDispatches } from "./services/customerDispatchService";
import { getHubDispatchBatch, loadHubDispatches, RECEIVING_HUB, recordHubDispatch, saveHubDispatches } from "./services/hubDispatchService";
import { getDeliveredHistory } from "./services/deliveryHistoryService";
import { getTripRevenue } from "./services/revenueService";
import { clearDemoSession, hasDemoSession, startDemoSession } from "./services/demoAuth";
import "./pages/TripPages.css";

const hubDropStops = [...new Set(hubBatch.parcels.map(({ dropLocation }) => dropLocation))];

/** Routes to the dashboard only during an active development preview. */
export function App() {
  // Read the stored demo session once so refreshing a signed-in tab keeps it open.
  const [signedIn, setSignedIn] = useState(hasDemoSession);
  const [pickups, setPickups] = useState(loadCustomerPickups);
  const [hubReceipt, setHubReceipt] = useState(loadHubBatchReceipt);
  const [dispatchReceipts, setDispatchReceipts] = useState(loadCustomerDispatches);
  const [hubDispatchReceipts, setHubDispatchReceipts] = useState(loadHubDispatches);
  const batch = getHubBatch(hubReceipt);
  const inventory = getOnboardParcels(pickups, batch.received);
  const completedDispatches = getCompletedCustomerDispatches(dispatchReceipts, inventory);
  const hubDispatch = getHubDispatchBatch(inventory, hubDispatchReceipts);
  const removedReferences = new Set([...completedDispatches, ...hubDispatch.received].map(({ reference }) => reference));
  const parcels = inventory.filter((parcel) => !removedReferences.has(parcel.reference));
  const customerDispatchHistory = getCustomerDispatchHistory(completedDispatches);
  const deliveryHistory = getDeliveredHistory(customerDispatchHistory);
  const revenue = getTripRevenue(deliveryHistory);
  const trip = getAssignedTrip(parcels, deliveryHistory.length);

  // Restore confirmed receiving and dispatch activity when the conductor refreshes this tab.
  useEffect(() => {
    if (signedIn) {
      saveCustomerPickups(pickups);
      if (hubReceipt) saveHubBatchReceipt(hubReceipt);
      saveCustomerDispatches(dispatchReceipts);
      saveHubDispatches(hubDispatchReceipts);
    }
  }, [dispatchReceipts, hubDispatchReceipts, hubReceipt, pickups, signedIn]);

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

  /** Applies the verified customer handover once and keeps the inventory totals in sync. */
  function handleCustomerDispatch(reference: string) {
    const deliveredAt = new Date().toISOString();
    setDispatchReceipts((current) => recordCustomerDispatch(current, parcels, reference, deliveredAt));
  }

  /** Transfers the confirmed hub manifest and updates the shared onboard inventory. */
  function handleHubDispatch(scanned: readonly string[]) {
    const handedOverAt = new Date().toISOString();
    setHubDispatchReceipts((current) => recordHubDispatch(current, inventory, scanned, handedOverAt));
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
          <Route path="/receive/hub" element={
            <HubHandoverPage key="receive-hub" trip={trip} direction="receive"
              batch={{ ...batch, hubName: batch.sourceHub, dropStops: hubDropStops, newlyTransferredCount: batch.newlyReceivedCount }}
              onConfirm={handleConfirmHubBatch} />
          } />
          <Route path="/onboard" element={<OnboardParcelsPage trip={trip} parcels={parcels} />} />
          <Route path="/onboard/value" element={<OnboardParcelValuePage trip={trip} parcels={parcels} />} />
          <Route
            path="/dispatch/customer"
            element={<DispatchByCustomerPage parcels={parcels} history={customerDispatchHistory} onDispatch={handleCustomerDispatch} />}
          />
          <Route path="/dispatch/hub" element={
            <HubHandoverPage key="dispatch-hub" trip={trip} direction="dispatch"
              batch={{ ...hubDispatch, hubName: RECEIVING_HUB, conductor: hubBatch.conductor, via: hubBatch.via, dropStops: hubDropStops, newlyTransferredCount: hubDispatch.received.length }}
              onConfirm={handleHubDispatch} />
          } />
          <Route path="/delivered" element={<DeliveredHistoryPage deliveries={deliveryHistory} />} />
          <Route path="/revenue" element={<RevenuePage revenue={revenue} />} />
          <Route path="/revenue/transactions" element={<RevenueTransactionsPage revenue={revenue} />} />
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
  const isCustomerDispatch = Boolean(useMatch("/dispatch/customer"));
  const isHubDispatch = Boolean(useMatch("/dispatch/hub"));
  const isDispatchPage = isCustomerDispatch || isHubDispatch;
  const isDeliveredPage = Boolean(useMatch("/delivered"));
  const isRevenuePage = Boolean(useMatch("/revenue"));
  const isTransactionsPage = Boolean(useMatch("/revenue/transactions"));
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState({ title: "", message: "" });

  /** Lets the user know when a visible portal section is still pending. */
  function showNotice(title: string, message = "This feature is unavailable in the current demo.") {
    setNotice({ title, message });
    dialog.current?.showModal();
  }

  /** Opens a new customer dispatch from either portal navigation control. */
  function openCustomerDispatch() {
    navigate(isCustomerDispatch ? "/dispatch/customer?start=1" : "/dispatch/customer");
  }

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard />, active: isDashboard || isParcelValuePage, onClick: () => navigate("/dashboard") },
    { id: "receive", label: "Receive", icon: <Package />, onClick: () => navigate("/receive/customer") },
    ...(isReceivePage ? [
      { id: "receive-customer", label: "Receive by customer", icon: <img src={receiveCustomerIcon} alt="" />, active: isCustomerReceive, onClick: () => navigate("/receive/customer") },
      { id: "receive-hub", label: "Receive by hub", icon: isHubReceive ? <img src={receiveCustomerIcon} alt="" /> : <Package />, active: isHubReceive, onClick: () => navigate("/receive/hub") },
    ] : []),
    { id: "onboard", label: "Onboard", icon: isOnboardPage ? <img src={onboardActiveIcon} alt="" /> : <BusFront />, active: isOnboardPage, onClick: () => navigate("/onboard") },
    { id: "dispatch", label: "Dispatch", icon: <ArrowRight />, onClick: openCustomerDispatch },
    ...(isDispatchPage ? [
      { id: "dispatch-customer", label: "Dispatch by customer", icon: <img src={isCustomerDispatch ? dispatchCustomerIcon : dispatchCustomerInactiveIcon} alt="" />, active: isCustomerDispatch, onClick: openCustomerDispatch },
      { id: "dispatch-hub", label: "Dispatch by hub", icon: <img src={isHubDispatch ? dispatchHubActiveIcon : dispatchHubIcon} alt="" />, active: isHubDispatch, onClick: () => navigate("/dispatch/hub") },
    ] : []),
    { id: "delivered", label: "Delivered", icon: isDeliveredPage ? <img src={deliveredActiveIcon} alt="" /> : <CheckCircle2 />, active: isDeliveredPage, onClick: () => navigate("/delivered") },
    { id: "revenue", label: "Revenue", icon: isRevenuePage || isTransactionsPage ? <img src={revenueActiveIcon} alt="" /> : <Wallet />, active: isRevenuePage || isTransactionsPage, onClick: () => navigate("/revenue") },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle />, onClick: () => showNotice("Breakdown") },
    { id: "settings", label: "Settings", icon: <Settings />, onClick: () => showNotice("Settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "pickup", label: "Pickup", icon: <Package className="h-3.5 w-3.5" />, onClick: () => navigate("/receive/customer") },
    { id: "dispatch", label: "Dispatch", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: openCustomerDispatch },
    { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate(isHubDispatch ? "/dispatch/hub?scan=1" : isHubReceive ? "/receive/hub?scan=1" : "/receive/customer?scan=1") },
  ];

  const { busRegistration, title: tripTitle } = trip;
  let pageTitle = "Dashboard Overview";
  if (isHubReceive) pageTitle = "Receive by Hub";
  else if (isCustomerReceive) pageTitle = "Receive By Customer";
  else if (isStopsPage) pageTitle = "Assigned Trip Stops Details";
  else if (isOnboardPage) pageTitle = "Onboard Details";
  else if (isParcelValuePage) pageTitle = "On-board Parcel Value";
  else if (isCustomerDispatch) pageTitle = "Dispatch by Customer";
  else if (isHubDispatch) pageTitle = "Dispatch by Hub";
  else if (isDeliveredPage) pageTitle = "Delivery details";
  else if (isRevenuePage) pageTitle = "Revenue";
  else if (isTransactionsPage) pageTitle = "Revenue Transactions";
  const pageSubtitle = isHubReceive ? `${hubBatch.sourceHub} · ${busRegistration} · ${tripTitle}`
    : isCustomerReceive ? `${busRegistration} · Receive parcels`
    : isOnboardPage ? "Onboard load & free slots"
    : isDispatchPage ? `Trip ${trip.tripNumber} · Bus ${busRegistration} · ${tripTitle}`
    : isDeliveredPage ? "Completed deliveries"
    : isRevenuePage ? "Delivery earnings summary" : "Conductor Portal";
  const pageClass = isReceivePage ? " conductor-trip-shell--receive" : isStopsPage ? " conductor-trip-shell--stops"
    : isDispatchPage ? " conductor-trip-shell--dispatch" : "";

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
