// Routes the Conductor Portal and shares demo pickup receipts across its pages.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { ArrowRight, BusFront, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { AssignedTripStopsPage } from "./pages/AssignedTripStopsPage";
import { AccountPage, SettingsPage } from "./pages/AccountPages";
import { SupportCenter, SupportPreview, useSupportCenter } from "./pages/SupportCenter";
import { BreakdownPage } from "./pages/BreakdownPage";
import { TripIncidents } from "./pages/TripIncidents";
import { ComplaintsPage } from "./pages/ComplaintsPage";
import { CustomerCarePanel, type CustomerCareView } from "./pages/CustomerCarePanel";
import { DashboardPage } from "./pages/DashboardPage";
import { loadCurrentTrip, previewTrip } from "./services/dashboardService";
import { CurrentDeliveries, DeliveredHistoryPage } from "./pages/DeliveredHistoryPage";
import { DispatchByCustomerPage } from "./pages/DispatchByCustomerPage";
import { CurrentCustomerDispatch } from "./pages/CurrentCustomerDispatch";
import { CurrentOnboard, OnboardParcelsPage, OnboardParcelValuePage } from "./pages/OnboardPages";
import { ReceiveByCustomerPage } from "./pages/ReceiveByCustomerPage";
import { HubHandoverPage } from "./pages/HubHandoverPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ForgotPasswordPage, ResetPasswordPage } from "./pages/PasswordRecoveryPages";
import { RevenuePage, RevenueTransactionsPage, RevenueStatement } from "./pages/RevenuePages";
import { SignInPage } from "./pages/SignInPage";
import receiveCustomerIcon from "./assets/receive/customer.svg";
import onboardActiveIcon from "./assets/onboard/nav-active.svg";
import dispatchCustomerIcon from "./assets/dispatch/customer.svg";
import dispatchCustomerInactiveIcon from "./assets/dispatch/customer-inactive.svg";
import dispatchHubIcon from "./assets/dispatch/hub.svg";
import dispatchHubActiveIcon from "./assets/dispatch/hub-active.svg";
import deliveredActiveIcon from "./assets/delivered/nav-active.svg";
import revenueActiveIcon from "./assets/revenue/nav-active.svg";
import breakdownActionIcon from "./assets/support/breakdown-action.svg";
import signOutIcon from "./assets/account/sign-out.svg";
import { getAssignedTrip, type AssignedTrip } from "./services/assignedTripService";
import { loadCustomerPickups, recordCustomerPickup, saveCustomerPickups } from "./services/customerParcelService";
import { getHubBatch, hubBatch, loadHubBatchReceipt } from "./services/hubBatchService";
import { CurrentHubHandover } from "./pages/CurrentHubHandover";
import { TripTracking } from "./pages/TripTracking";
import { getOnboardParcels } from "./services/onboardParcelService";
import { getCompletedCustomerDispatches, getCustomerDispatchHistory, loadCustomerDispatches, recordCustomerDispatch, saveCustomerDispatches } from "./services/customerDispatchService";
import { getHubDispatchBatch, loadHubDispatches, RECEIVING_HUB } from "./services/hubDispatchService";
import { getDeliveredHistory } from "./services/deliveryHistoryService";
import { getTripRevenue } from "./services/revenueService";
import {
  getConductorNotifications, getMyComplaints, loadConductorSupport, markNotificationRead,
  recordBreakdown, recordComplaint, saveConductorSupport, type BreakdownDetails, type ComplaintDetails,
} from "./services/conductorSupportService";
import {
  loadConductorAccount, saveConductorAccount, showsBellAlert,
} from "./services/conductorAccountService";
import { preparePreview, clearSession, restoreSession, revoke, sessionKey, type ConductorSession } from "./services/conductorAuth";
import "./pages/TripPages.css";

const hubDropStops = [...new Set(hubBatch.parcels.map(({ dropLocation }) => dropLocation))];

/** Validate saved sessions before rendering any protected route. */
export function App() {
  const [session, setSession] = useState<ConductorSession | null | undefined>(undefined);

  // Discard late responses when React remounts or another tab changes its login.
  useEffect(() => {
    let version = 0;
    function restore() {
      const request = ++version;
      setSession(undefined);
      restoreSession().catch(() => null).then((value) => {
        if (request !== version) return;
        if (value) preparePreview(value.id);
        setSession(value);
      });
    }
    function onStorage(event: StorageEvent) {
      if (event.key === sessionKey || event.key === null) restore();
    }
    restore();
    window.addEventListener("storage", onStorage);
    return () => { version++; window.removeEventListener("storage", onStorage); };
  }, []);

  // Expire the UI with the server-issued token, including after sleep.
  useEffect(() => {
    if (!session) return;
    const expire = () => {
      if (Date.now() >= session.expiresAt) setSession(null);
    };
    const timer = window.setTimeout(expire, Math.max(0, session.expiresAt - Date.now()));
    window.addEventListener("focus", expire);
    return () => { clearTimeout(timer); window.removeEventListener("focus", expire); };
  }, [session]);

  if (session === undefined) return <p role="status">Checking session...</p>;
  return <Portal key={session?.id ?? "guest"} session={session} setSession={setSession} />;
}

/** Keep the local trip preview separate from the authenticated identity. */
function Portal({ session, setSession }: {
  session: ConductorSession | null;
  setSession: (session: ConductorSession | null) => void;
}) {
  const signedIn = Boolean(session);
  const center = useSupportCenter(previewTrip ? null : session);
  const [pickups, setPickups] = useState(loadCustomerPickups);
  const [hubReceipt] = useState(loadHubBatchReceipt);
  const [dispatchReceipts, setDispatchReceipts] = useState(loadCustomerDispatches);
  const [hubDispatchReceipts] = useState(loadHubDispatches);
  const [support, setSupport] = useState(loadConductorSupport);
  const [account, setAccount] = useState(() => {
    const saved = loadConductorAccount();
    return session ? { ...saved, profile: { ...saved.profile, displayName: session.name } } : saved;
  });
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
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
  const notifications = getConductorNotifications(support, trip);
  const complaints = getMyComplaints(support);

  // Restore confirmed receiving and dispatch activity when the conductor refreshes this tab.
  useEffect(() => {
    if (signedIn) {
      saveCustomerPickups(pickups);
      saveCustomerDispatches(dispatchReceipts);
      saveConductorSupport(support);
      saveConductorAccount(account);
    }
  }, [account, dispatchReceipts, pickups, signedIn, support]);

  /** Close local access immediately, even if the server is offline. */
  function handleSignOut() {
    clearSession();
    setSession(null);
    if (session) void revoke(session.token);
  }

  /** Updates the shared receipt list so history and bus capacity stay in sync. */
  function handleReceive(bookingNumber: string) {
    const receivedAt = new Date().toISOString();
    setPickups((current) => recordCustomerPickup(current, bookingNumber, receivedAt));
  }

  /** Applies the verified customer handover once and keeps the inventory totals in sync. */
  function handleCustomerDispatch(reference: string) {
    const deliveredAt = new Date().toISOString();
    setDispatchReceipts((current) => recordCustomerDispatch(current, parcels, reference, deliveredAt));
  }

  /** Records the saved incident and makes its notification available in the portal. */
  function handleBreakdown(details: BreakdownDetails) {
    const submittedAt = new Date().toISOString();
    setSupport((current) => recordBreakdown(current, details, submittedAt));
  }

  /** Records a submitted complaint before the notification page opens. */
  function handleComplaint(details: ComplaintDetails) {
    const submittedAt = new Date().toISOString();
    setSupport((current) => recordComplaint(current, details, submittedAt));
  }

  return (
    <BrowserRouter>
      <Routes>
        {import.meta.env.DEV && <Route path="/preview/support/:section" element={<SupportPreview />} />}
        {import.meta.env.DEV && <Route path="/preview/revenue" element={<RevenueStatement />} />}
        {import.meta.env.DEV && <Route path="/preview/revenue/transactions" element={<RevenueStatement transactions />} />}
        <Route
          path="/sign-in"
          element={signedIn ? <Navigate replace to="/dashboard" /> : <SignInPage onSignIn={(user) => { preparePreview(user.id); setSession(user); }} />}
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage onRequest={setRecoveryEmail} />} />
        <Route path="/reset-password" element={<ResetPasswordPage email={recoveryEmail} onClear={() => setRecoveryEmail(null)} onSuccess={handleSignOut} />} />
        <Route element={signedIn
          ? <ConductorLayout session={session} trip={trip} displayName={center.data?.profile.displayName ?? account.profile.displayName}
            hasUnreadNotifications={previewTrip ? notifications.some(n => showsBellAlert(n, account.preferences))
              : Boolean(center.data?.notifications.some(n => showsBellAlert(n, center.data!.preferences)))} onSignOut={handleSignOut} />
          : <Navigate replace to="/sign-in" />}>
          <Route path="/dashboard" element={session && <CurrentTripPage session={session} sample={trip} />} />
          <Route path="/trip/stops" element={session && <CurrentTripPage session={session} sample={trip} schedule />} />
          <Route path="/receive/customer" element={session && <ReceiveByCustomerPage session={session} pickups={pickups} onReceive={handleReceive} />} />
          <Route path="/receive/hub" element={
            !previewTrip ? session && <CurrentHubHandover key="receive" direction="receive" session={session} /> :
            <HubHandoverPage key="receive-hub" trip={trip} direction="receive"
              batch={{ ...batch, hubName: batch.sourceHub, dropStops: hubDropStops }} />
          } />
          <Route path="/onboard" element={previewTrip ? <OnboardParcelsPage trip={trip} parcels={parcels} />
            : session && <CurrentOnboard session={session} />} />
          <Route path="/onboard/value" element={previewTrip ? <OnboardParcelValuePage trip={trip} parcels={parcels} />
            : session && <CurrentOnboard session={session} values />} />
          <Route
            path="/dispatch/customer"
            element={previewTrip ? <DispatchByCustomerPage parcels={parcels} history={customerDispatchHistory} onDispatch={handleCustomerDispatch} />
              : session && <CurrentCustomerDispatch session={session} />}
          />
          <Route path="/dispatch/hub" element={
            !previewTrip ? session && <CurrentHubHandover key="dispatch" direction="dispatch" session={session} /> :
            <HubHandoverPage key="dispatch-hub" trip={trip} direction="dispatch"
              batch={{ ...hubDispatch, hubName: RECEIVING_HUB, conductor: hubBatch.conductor, via: hubBatch.via, dropStops: hubDropStops }} />
          } />
          <Route path="/delivered" element={previewTrip ? <DeliveredHistoryPage deliveries={deliveryHistory} />
            : session && <CurrentDeliveries session={session} />} />
          <Route path="/revenue" element={previewTrip ? <RevenuePage revenue={revenue} /> : session && <RevenueStatement session={session} />} />
          <Route path="/revenue/transactions" element={previewTrip ? <RevenueTransactionsPage revenue={revenue} /> : session && <RevenueStatement session={session} transactions />} />
          <Route path="/breakdown" element={previewTrip
            ? <BreakdownPage trip={trip} reports={support.breakdowns} onSave={handleBreakdown} />
            : session && <TripIncidents session={session} />} />
          {!previewTrip ? ["complaints", "notifications", "settings", "account"].map(path =>
            <Route key={path} path={"/" + path} element={<SupportCenter center={center} onSignOut={handleSignOut} />} />
          ) : <>
          <Route path="/complaints" element={<ComplaintsPage trip={trip} complaints={complaints} onSubmit={handleComplaint} />} />
          <Route path="/notifications" element={
            <NotificationsPage notifications={notifications} onRead={(id) => setSupport((current) => markNotificationRead(current, id))} />
          } />
          <Route path="/settings" element={
            <SettingsPage preferences={account.preferences} onSave={(preferences) => setAccount((current) => ({ ...current, preferences }))} />
          } />
          <Route path="/account" element={
            <AccountPage email={session?.email} profile={account.profile} deliveryCount={trip.parcelsDelivered} complaintCount={complaints.length}
              netRevenueLkr={revenue.netRevenueLkr} onSave={(profile) => setAccount((current) => ({ ...current, profile }))}
              onSignOut={handleSignOut} />
          } />
          </>}
        </Route>
        <Route path="*" element={<Navigate replace to={signedIn ? "/dashboard" : "/sign-in"} />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Both trip views use the same service and never substitute sample data on failure. */
function CurrentTripPage({ session, sample, schedule = false }: {
  session: ConductorSession;
  sample: AssignedTrip;
  schedule?: boolean;
}) {
  const [result, setResult] = useState<AssignedTrip | null | string>();
  const [attempt, setAttempt] = useState(0);

  // Cancel requests when leaving the screen or switching accounts.
  useEffect(() => {
    if (previewTrip) return;
    const controller = new AbortController();
    setResult(undefined);
    loadCurrentTrip(session.token, session.id, controller.signal).then(trip => {
      if (!controller.signal.aborted) setResult(trip);
    }).catch(error => {
      if (!controller.signal.aborted) setResult(error.message === "Access denied"
        ? "Assignment access denied. Sign in again or contact your administrator."
        : "Could not load your assignment. Check the connection and try again.");
    });
    return () => controller.abort();
  }, [session, attempt, schedule]);

  const trip = previewTrip ? sample : result;
  if (trip === undefined) return <p role="status">Loading your assignment…</p>;
  if (trip === null || typeof trip === "string") {
    return (
      <section className="trip-card">
        <p role="status">{trip ?? "No current trip assigned."}</p>
        <Button type="button" variant="outline" onClick={() => setAttempt(value => value + 1)}>Refresh assignment</Button>
      </section>
    );
  }
  return schedule ? <AssignedTripStopsPage trip={trip} /> : <DashboardPage trip={trip} />;
}

/** Reuses the portal chrome and gives stops a full-width schedule. */
function ConductorLayout({
  session, trip, displayName, hasUnreadNotifications, onSignOut,
}: {
  session: ConductorSession | null;
  trip: AssignedTrip;
  displayName: string;
  hasUnreadNotifications: boolean;
  onSignOut: () => void;
}) {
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
  const isBreakdownPage = Boolean(useMatch("/breakdown"));
  const isComplaintsPage = Boolean(useMatch("/complaints"));
  const isNotificationsPage = Boolean(useMatch("/notifications"));
  const isSettingsPage = Boolean(useMatch("/settings"));
  const isAccountPage = Boolean(useMatch("/account"));
  const navigate = useNavigate();
  const shell = useRef<HTMLDivElement>(null);
  const [breakdownSlot, setBreakdownSlot] = useState<HTMLElement | null>(null);
  const [profileCard, setProfileCard] = useState<HTMLElement | null>(null);
  const [customerCareView, setCustomerCareView] = useState<CustomerCareView>(null);

  // Attach Conductor controls to the shared header and profile card.
  useLayoutEffect(() => {
    setProfileCard(shell.current?.querySelector<HTMLElement>(":scope > div > aside > div:last-child > div") ?? null);
    const actions = shell.current?.querySelector('header button[aria-label="Notifications"]')?.parentElement;
    if (!actions) return;

    const slot = document.createElement("span");
    slot.className = "conductor-topbar-slot";
    actions.prepend(slot);
    setBreakdownSlot(slot);
    return () => slot.remove();
  }, []);

  /** Opens a new customer dispatch from either portal navigation control. */
  function openCustomerDispatch() {
    navigate(isCustomerDispatch ? "/dispatch/customer?start=1" : "/dispatch/customer");
  }

  /** Opens the scanner for the current handover, defaulting to customer pickup. */
  function openQrScanner() {
    const scannerPath = isCustomerDispatch ? "/dispatch/customer"
      : "/receive/customer";
    navigate(`${scannerPath}?scan=1`);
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
    { id: "settings", label: "Settings", icon: <Settings />, active: isSettingsPage, onClick: () => navigate("/settings") },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "pickup", label: "Pickup", icon: <Package className="h-3.5 w-3.5" />, onClick: () => navigate("/receive/customer") },
    { id: "dispatch", label: "Dispatch", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: openCustomerDispatch },
    isHubReceive || isHubDispatch ? { id: "onboard", label: "Onboard parcels", icon: <Package className="h-3.5 w-3.5" />, primary: true, onClick: () => navigate("/onboard") }
      : { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true, onClick: openQrScanner },
  ];

  const { busRegistration, title: tripTitle } = trip;
  let pageTitle = "Dashboard Overview";
  if (isHubReceive) pageTitle = "Receive by Hub";
  else if (isCustomerReceive) pageTitle = "Receive By Customer";
  else if (isStopsPage) pageTitle = "Assigned Trip Stops Details";
  else if (isOnboardPage) pageTitle = "Onboard Details";
  else if (isParcelValuePage) pageTitle = previewTrip ? "On-board Parcel Value" : "Onboard order charges";
  else if (isCustomerDispatch) pageTitle = "Dispatch by Customer";
  else if (isHubDispatch) pageTitle = "Dispatch by Hub";
  else if (isDeliveredPage) pageTitle = "Delivery details";
  else if (isRevenuePage) pageTitle = "Revenue";
  else if (isTransactionsPage) pageTitle = "Revenue Transactions";
  else if (isBreakdownPage) pageTitle = previewTrip ? "Breakdown" : "Breakdowns and parcel exceptions";
  else if (isComplaintsPage) pageTitle = "Complaints";
  else if (isNotificationsPage) pageTitle = "Notifications";
  else if (isSettingsPage) pageTitle = "Settings";
  else if (isAccountPage) pageTitle = "Account";
  const pageSubtitle = isHubReceive ? (previewTrip ? `${hubBatch.sourceHub} · ${busRegistration} · ${tripTitle}` : "Current trip · Hub handover")
    : isCustomerReceive ? "Receive parcels"
    : isOnboardPage ? "Onboard load & free slots"
    : isCustomerDispatch && !previewTrip ? "Receiver verification"
    : isHubDispatch && !previewTrip ? "Current trip · Hub receipts"
    : isBreakdownPage && !previewTrip ? "Current trip reports"
    : isDispatchPage || isBreakdownPage ? `Trip ${trip.tripNumber} · Bus ${busRegistration} · ${tripTitle}`
    : isDeliveredPage ? "Completed deliveries"
    : isRevenuePage ? "Delivery earnings summary" : "Conductor Portal";
  const pageClass = isReceivePage ? " conductor-trip-shell--receive" : isStopsPage || isComplaintsPage ? " conductor-trip-shell--full-width"
    : isDispatchPage ? " conductor-trip-shell--dispatch" : "";

  return (
    <div ref={shell} className={`conductor-trip-shell${pageClass}`} data-has-unread={hasUnreadNotifications}>
      <PortalLayout
        portalName="Conductor Portal"
        pageTitle={pageTitle}
        pageSubtitle={pageSubtitle}
        navItems={navItems}
        quickActions={quickActions}
        userName={displayName}
        userRole="Conductor"
        onNotificationsClick={() => navigate("/notifications")}
        onComplaintsClick={() => navigate("/complaints")}
        onCustomerCareClick={() => setCustomerCareView((current) => current ? null : "chat")}
      >
        {previewTrip && (
          <p className="trip-muted" role="note">Preview: trip and parcel records on this page are examples.</p>
        )}
        {session && !previewTrip && <TripTracking session={session} dashboard={isDashboard} />}
        <Outlet />
        {isDashboard && (
          <div className="dashboard-session-actions">
            <Link className="onboard-value-link" to="/settings">Settings</Link>
            <Button type="button" variant="ghost" onClick={onSignOut}>Sign out</Button>
          </div>
        )}
      </PortalLayout>
      <CustomerCarePanel view={customerCareView} onViewChange={setCustomerCareView} />
      {breakdownSlot && createPortal(
        <NavLink className="conductor-topbar-breakdown" to="/breakdown">
          <img src={breakdownActionIcon} alt="" />
          Breakdown
        </NavLink>,
        breakdownSlot,
      )}
      {profileCard && createPortal(
        <>
          <NavLink className="conductor-profile-link" to="/account" aria-label={`Open account for ${displayName}`} />
          <button type="button" className="conductor-profile-sign-out" aria-label="Sign out" title="Sign out" onClick={onSignOut}>
            <img src={signOutIcon} alt="" />
          </button>
        </>,
        profileCard,
      )}
    </div>
  );
}
