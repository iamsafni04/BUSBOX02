// Route authenticated conductors to live BusBox services.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { ArrowRight, BusFront, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { AssignedTripStopsPage } from "./pages/AssignedTripStopsPage";
import { SupportCenter, useSupportCenter } from "./pages/SupportCenter";
import { TripIncidents } from "./pages/TripIncidents";
import { CustomerCarePanel, type CustomerCareView } from "./pages/CustomerCarePanel";
import { DashboardPage } from "./pages/DashboardPage";
import { loadCurrentTrip } from "./services/dashboardService";
import { CurrentDeliveries } from "./pages/DeliveredHistoryPage";
import { CurrentCustomerDispatch } from "./pages/CurrentCustomerDispatch";
import { CurrentOnboard } from "./pages/OnboardPages";
import { ReceiveByCustomerPage } from "./pages/ReceiveByCustomerPage";
import { ForgotPasswordPage, ResetPasswordPage } from "./pages/PasswordRecoveryPages";
import { RevenueStatement } from "./pages/RevenuePages";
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
import { type AssignedTrip } from "./services/assignedTripService";
import { CurrentHubHandover } from "./pages/CurrentHubHandover";
import { TripTracking } from "./pages/TripTracking";
import {
  showsBellAlert,
} from "./services/conductorAccountService";
import { clearSession, restoreSession, revoke, sessionKey, type ConductorSession } from "./services/conductorAuth";
import "./pages/TripPages.css";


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

/** Keep account data scoped to the signed-in conductor. */
function Portal({ session, setSession }: {
  session: ConductorSession | null;
  setSession: (session: ConductorSession | null) => void;
}) {
  const signedIn = Boolean(session);
  const center = useSupportCenter(session);
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
  /** Close local access immediately, even if the server is offline. */
  function handleSignOut() {
    clearSession();
    setSession(null);
    if (session) void revoke(session.token);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/sign-in"
          element={signedIn ? <Navigate replace to="/dashboard" /> : <SignInPage onSignIn={setSession} />}
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage onRequest={setRecoveryEmail} />} />
        <Route path="/reset-password" element={<ResetPasswordPage email={recoveryEmail} onClear={() => setRecoveryEmail(null)} onSuccess={handleSignOut} />} />
        <Route element={signedIn
          ? <ConductorLayout session={session} displayName={center.data?.profile.displayName ?? session?.name ?? ""}
            hasUnreadNotifications={Boolean(center.data?.notifications.some(n => showsBellAlert(n, center.data!.preferences)))} onSignOut={handleSignOut} />
          : <Navigate replace to="/sign-in" />}>
          <Route path="/dashboard" element={session && <CurrentTripPage session={session} />} />
          <Route path="/trip/stops" element={session && <CurrentTripPage session={session} schedule />} />
          <Route path="/receive/customer" element={session && <ReceiveByCustomerPage session={session} />} />
          <Route path="/receive/hub" element={session && <CurrentHubHandover session={session} key="receive" direction="receive" />} />
          <Route path="/onboard" element={session && <CurrentOnboard session={session} />} />
          <Route path="/onboard/value" element={session && <CurrentOnboard session={session} values />} />
          <Route path="/dispatch/customer" element={session && <CurrentCustomerDispatch session={session} />} />
          <Route path="/dispatch/hub" element={session && <CurrentHubHandover session={session} key="dispatch" direction="dispatch" />} />
          <Route path="/delivered" element={session && <CurrentDeliveries session={session} />} />
          <Route path="/revenue" element={session && <RevenueStatement session={session} />} />
          <Route path="/revenue/transactions" element={session && <RevenueStatement session={session} transactions />} />
          <Route path="/breakdown" element={session && <TripIncidents session={session} />} />
          {["complaints", "notifications", "settings", "account"].map(path =>
            <Route key={path} path={"/" + path} element={<SupportCenter center={center} onSignOut={handleSignOut} />} />
          )}
        </Route>
        <Route path="*" element={<Navigate replace to={signedIn ? "/dashboard" : "/sign-in"} />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Run diagnostics only on demand, using the current session rather than a copied token. */
function LiveChecks({ session }: { session: ConductorSession }) {
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<string[]>([]);
  useEffect(() => {
    if (!running) return;
    const controller = new AbortController();
    import("./services/liveChecks").then(module => module.checkLiveReads(session, controller.signal))
      .then(results => { if (!controller.signal.aborted) setRows(results); })
      .catch(() => { if (!controller.signal.aborted) setRows(["Could not run checks."]); })
      .finally(() => { if (!controller.signal.aborted) setRunning(false); });
    return () => controller.abort();
  }, [running, session]);
  return <section className="trip-card">
    <Button type="button" variant="outline" disabled={running} onClick={() => setRunning(true)}>
      {running ? "Checking live data…" : "Check live data"}
    </Button>
    <div role="status">{!running && rows.map(row => <p key={row}>{row}</p>)}</div>
  </section>;
}

/** Both trip views use the same service and never substitute sample data on failure. */
function CurrentTripPage({ session, schedule = false }: {
  session: ConductorSession;
  schedule?: boolean;
}) {
  const [result, setResult] = useState<AssignedTrip | null | string>();
  const [attempt, setAttempt] = useState(0);

  // Cancel requests when leaving the screen or switching accounts.
  useEffect(() => {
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

  const trip = result;
  const checks = import.meta.env.DEV && !schedule && <LiveChecks key={session.id} session={session} />;
  if (trip === undefined) return <p role="status">Loading your assignment…</p>;
  if (trip === null || typeof trip === "string") {
    return (
      <section className="trip-card">
        <p role="status">{trip ?? "No current trip assigned."}</p>
        {checks}
        <Button type="button" variant="outline" onClick={() => setAttempt(value => value + 1)}>Refresh assignment</Button>
      </section>
    );
  }
  return schedule ? <AssignedTripStopsPage trip={trip} /> : <><DashboardPage trip={trip} />{checks}</>;
}

/** Reuses the portal chrome and gives stops a full-width schedule. */
function ConductorLayout({
  session, displayName, hasUnreadNotifications, onSignOut,
}: {
  session: ConductorSession | null;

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

  let pageTitle = "Dashboard Overview";
  if (isHubReceive) pageTitle = "Receive by Hub";
  else if (isCustomerReceive) pageTitle = "Receive By Customer";
  else if (isStopsPage) pageTitle = "Assigned Trip Stops Details";
  else if (isOnboardPage) pageTitle = "Onboard Details";
  else if (isParcelValuePage) pageTitle = "Onboard order charges";
  else if (isCustomerDispatch) pageTitle = "Dispatch by Customer";
  else if (isHubDispatch) pageTitle = "Dispatch by Hub";
  else if (isDeliveredPage) pageTitle = "Delivery details";
  else if (isRevenuePage) pageTitle = "Revenue";
  else if (isTransactionsPage) pageTitle = "Revenue Transactions";
  else if (isBreakdownPage) pageTitle = "Breakdowns and parcel exceptions";
  else if (isComplaintsPage) pageTitle = "Complaints";
  else if (isNotificationsPage) pageTitle = "Notifications";
  else if (isSettingsPage) pageTitle = "Settings";
  else if (isAccountPage) pageTitle = "Account";
  const pageSubtitle = isHubReceive ? "Current trip ? Hub handover"
    : isCustomerReceive ? "Receive parcels"
    : isOnboardPage ? "Onboard load & free slots"
    : isCustomerDispatch ? "Receiver verification"
    : isHubDispatch ? "Current trip · Hub receipts"
    : isBreakdownPage ? "Current trip reports"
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
        {session && <TripTracking session={session} dashboard={isDashboard} />}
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
