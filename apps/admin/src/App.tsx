// Root BusBox Admin Portal application wiring all 14 finalized Figma screens, shared layout, and live state.
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Bus,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import {
  PortalLayout,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";
import {
  INITIAL_BUSES,
  INITIAL_CONDUCTOR_REVENUE,
  INITIAL_CUSTOMERS,
  INITIAL_HUBS,
  INITIAL_INCIDENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARCELS,
  INITIAL_PAYOUTS,
  INITIAL_PRICING,
  INITIAL_ROUTES,
  INITIAL_USERS,
  type AdminBus,
  type AdminCustomer,
  type AdminHub,
  type AdminIncident,
  type AdminNotification,
  type AdminParcel,
  type AdminPayout,
  type AdminPricingConfig,
  type AdminRoute,
  type AdminUserRole,
} from "./services/adminData";
import {
  checkApiHealth,
  createBusViaApi,
  createHubViaApi,
  createRouteViaApi,
  createStaffUserViaApi,
  fetchAdminOverview,
  getStoredAdminToken,
  loginAdminViaApi,
  paySettlementViaApi,
  resolveIncidentViaApi,
  savePricingViaApi,
  setStoredAdminToken,
  updateUserActiveViaApi,
  verifyCustomerViaApi,
} from "./services/adminApi";
import {
  AddBusModal,
  AddHubModal,
  AddRouteModal,
  CreateRoleUserModal,
  CustomerCareModal,
  NotificationsModal,
} from "./components/AdminModals";
import { LoginPage, type DemoAdmin } from "./pages/LoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HubsPage } from "./pages/HubsPage";
import { CustomersPage } from "./pages/CustomersPage";
import { UsersRolesPage } from "./pages/UsersRolesPage";
import { BusesRoutesPage } from "./pages/BusesRoutesPage";
import { ParcelsPage } from "./pages/ParcelsPage";
import { AccountsPaymentsPage } from "./pages/AccountsPaymentsPage";
import { ComplaintsAccidentsPage } from "./pages/ComplaintsAccidentsPage";
import { PricingPage } from "./pages/PricingPage";
import { LiveMapPage } from "./pages/LiveMapPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";

type AdminPageId =
  | "login"
  | "forgot-password"
  | "dashboard"
  | "hubs"
  | "customers"
  | "roles"
  | "buses-routes"
  | "parcels"
  | "payments"
  | "complaints"
  | "pricing"
  | "live-map"
  | "reports"
  | "settings";

// Page headings displayed inside the unified Top Bar.
const PAGE_HEADERS: Record<Exclude<AdminPageId, "login" | "forgot-password">, { title: string; subtitle: string }> = {
  dashboard: { title: "Admin Home Dashboard", subtitle: "Live Sri Lanka bus corridors, parcel pipeline & urgent alerts" },
  hubs: { title: "Hubs Management", subtitle: "Regional BusBox transfer stations & daily parcel capacity" },
  customers: { title: "Customers & Ban Control", subtitle: "Manage B2B & individual accounts, COD balances, and bans" },
  roles: { title: "Users & Roles", subtitle: "Create and govern Bus Management, Hub Operator & Support roles" },
  "buses-routes": { title: "Buses & Routes", subtitle: "Partner inter-city buses and scheduled Sri Lankan routes" },
  parcels: { title: "Parcels Ledger", subtitle: "Track every parcel from Booking Number to verified OTP delivery" },
  payments: { title: "Accounts & Payments", subtitle: "Conductor revenue, conductor payouts, and COD customer settlements" },
  complaints: { title: "Complaints, Accidents & Care", subtitle: "Roadside accident response, customer disputes & care desk" },
  pricing: { title: "Pricing & Tariffs", subtitle: "Configure base fares, weight rates, transfer fees & commission shares" },
  "live-map": { title: "Live Sri Lanka Map", subtitle: "Real-time directional bus tracking across all active corridors" },
  reports: { title: "Reports & Analytics", subtitle: "Corridor earnings, delivery KPIs, and downloadable CSV exports" },
  settings: { title: "System Settings", subtitle: "QR HMAC security, receiver OTP policies, and alert rules" },
};

// Valid Admin page identifiers used for sidebar navigation and optional ?page= deep links.
const VALID_ADMIN_PAGES: AdminPageId[] = [
  "login",
  "forgot-password",
  "dashboard",
  "hubs",
  "customers",
  "roles",
  "buses-routes",
  "parcels",
  "payments",
  "complaints",
  "pricing",
  "live-map",
  "reports",
  "settings",
];

/** Reads an optional ?page=<id> URL parameter so any Admin screen can be opened directly. */
function getInitialAdminPage(): AdminPageId {
  const param = new URLSearchParams(window.location.search).get("page") as AdminPageId | null;
  return param && VALID_ADMIN_PAGES.includes(param) ? param : "dashboard";
}

/**
 * Main BusBox Admin Portal component managing navigation across all 14 screens and shared interactive state.
 */
export function App() {
  // Hold the requested destination until the demo sign-in is complete.
  const [destination, setDestination] = useState(getInitialAdminPage);
  const [activePage, setActivePage] = useState<AdminPageId>(
    destination === "forgot-password" ? "forgot-password" : "login"
  );
  const [demoAccount, setDemoAccount] = useState<DemoAdmin>();
  const [adminName, setAdminName] = useState("Ahamed");
  const [apiMode, setApiMode] = useState<"checking" | "live" | "demo">("checking");

  // Return to the login screen without leaving a dashboard link in the address bar.
  function handleLogout() {
    setStoredAdminToken(null);
    setIsSimulating(false);
    setModal(null);
    setDestination("dashboard");
    window.history.replaceState(null, "", window.location.pathname);
    setActivePage("login");
  }

  // Interactive frontend state backed by shared Supabase API (with demo fallback when unconfigured).
  const [hubs, setHubs] = useState<AdminHub[]>(INITIAL_HUBS);
  const [customers, setCustomers] = useState<AdminCustomer[]>(INITIAL_CUSTOMERS);
  const [users, setUsers] = useState<AdminUserRole[]>(INITIAL_USERS);
  const [buses, setBuses] = useState<AdminBus[]>(INITIAL_BUSES);
  const [routes, setRoutes] = useState<AdminRoute[]>(INITIAL_ROUTES);
  const [parcels, setParcels] = useState<AdminParcel[]>(INITIAL_PARCELS);
  const [payouts, setPayouts] = useState<AdminPayout[]>(INITIAL_PAYOUTS);
  const [incidents, setIncidents] = useState<(AdminIncident & { kind?: "complaint" | "breakdown" | "exception" })[]>(INITIAL_INCIDENTS);
  const [pricing, setPricing] = useState<AdminPricingConfig>(INITIAL_PRICING);
  const [notifications, setNotifications] = useState<AdminNotification[]>(INITIAL_NOTIFICATIONS);

  // Detect shared API & Supabase database connectivity on startup.
  useEffect(() => {
    void (async () => {
      const health = await checkApiHealth();
      if (health?.supabaseConfigured && health.databaseStatus === "connected") {
        setApiMode("live");
        if (getStoredAdminToken()) {
          await syncLiveOverview();
        }
      } else {
        setApiMode("demo");
      }
    })();
  }, []);

  /** Pulls live data from all shared Supabase tables via apps/api when authenticated. */
  async function syncLiveOverview() {
    try {
      const live = await fetchAdminOverview();
      if (live.hubs.length) setHubs(live.hubs);
      if (live.customers.length) setCustomers(live.customers);
      if (live.users.length) setUsers(live.users);
      if (live.buses.length) setBuses(live.buses);
      if (live.routes.length) setRoutes(live.routes);
      if (live.parcels.length) setParcels(live.parcels);
      if (live.payouts.length) setPayouts(live.payouts);
      if (live.incidents.length) setIncidents(live.incidents);
      if (live.pricing) setPricing(live.pricing);
      if (live.notifications.length) setNotifications(live.notifications);
    } catch {
      // Keep local fallback records if token expired or migration has not been applied yet.
    }
  }

  // Live map selection and GPS motion simulator state.
  const [selectedBusPlate, setSelectedBusPlate] = useState<string | null>(INITIAL_BUSES[0].plateNumber);
  const [isSimulating, setIsSimulating] = useState(false);

  // Active modal state for quick actions, notifications, and Customer Care.
  const [modal, setModal] = useState<
    null | "add-hub" | "add-route" | "add-bus" | "create-role" | "notifications" | "customer-care"
  >(null);

  // Smoothly nudges buses along their compass headings when Live GPS Simulation is enabled.
  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => {
      setBuses((prev) =>
        prev.map((bus) => {
          if (bus.status !== "On Route") return bus;
          const rad = ((bus.headingDeg - 90) * Math.PI) / 180;
          const nextX = Math.max(25, Math.min(72, bus.mapX + Math.cos(rad) * 1.1));
          const nextY = Math.max(14, Math.min(86, bus.mapY + Math.sin(rad) * 1.1));
          // Gently turn the bus around when reaching corridor endpoints for continuous demo motion.
          const reachedEdge = nextX <= 26 || nextX >= 71 || nextY <= 15 || nextY >= 85;
          return {
            ...bus,
            mapX: Number(nextX.toFixed(1)),
            mapY: Number(nextY.toFixed(1)),
            headingDeg: reachedEdge ? (bus.headingDeg + 180) % 360 : bus.headingDeg,
          };
        })
      );
    }, 1400);
    return () => window.clearInterval(timer);
  }, [isSimulating]);

  // --- Interactive Admin Actions (Synced to Shared Supabase API when live) ---

  function handleAddHub(data: {
    code: string;
    name: string;
    city: string;
    province: string;
    managerName: string;
    phone: string;
    dailyCapacity: number;
  }) {
    setHubs((prev) => [
      {
        id: `hub-${Date.now()}`,
        activeParcels: 0,
        status: "Active",
        ...data,
      },
      ...prev,
    ]);
    setActivePage("hubs");
    if (apiMode === "live" && getStoredAdminToken()) {
      void createHubViaApi(data).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleAddRoute(data: {
    routeCode: string;
    origin: string;
    destination: string;
    stops: string[];
    distanceKm: number;
  }) {
    setRoutes((prev) => [
      {
        id: `rt-${Date.now()}`,
        activeBuses: 1,
        status: "Active",
        ...data,
      },
      ...prev,
    ]);
    setActivePage("buses-routes");
    if (apiMode === "live" && getStoredAdminToken()) {
      void createRouteViaApi({
        name: `${data.origin} → ${data.destination}`,
        stops: data.stops,
      }).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleAddBus(data: {
    plateNumber: string;
    operatorName: string;
    routeName: string;
    conductorName: string;
    capacityKg: number;
  }) {
    setBuses((prev) => [
      {
        id: `bus-${Date.now()}`,
        activeParcels: 0,
        status: "On Route",
        mapX: 48,
        mapY: 50,
        headingDeg: 45,
        speedKmh: 45,
        currentLocation: "Departed Colombo Hub",
        ...data,
      },
      ...prev,
    ]);
    setActivePage("buses-routes");
    if (apiMode === "live" && getStoredAdminToken()) {
      void createBusViaApi({
        plateNumber: data.plateNumber,
        parcelCapacity: Math.max(10, Math.round(data.capacityKg / 10)),
      }).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleCreateRoleUser(data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    nicNumber: string;
    address: string;
    role: AdminUserRole["role"];
    assignedScope: string;
    govCredential: string;
    employeeCode?: string;
    ntcLicenseNo?: string;
    licenseExpiryDate?: string;
    companyName?: string;
    brNumber?: string;
    ntcPermitNo?: string;
    emergencyPhone?: string;
  }) {
    setUsers((prev) => [
      {
        id: `usr-${Date.now()}`,
        name: data.name,
        email: data.email,
        phone: data.phone,
        nicNumber: data.nicNumber,
        role: data.role,
        assignedScope: data.assignedScope,
        govCredential: data.govCredential,
        status: "Active",
        lastActive: "Just provisioned",
      },
      ...prev,
    ]);
    setActivePage("roles");
    if (apiMode === "live" && getStoredAdminToken()) {
      const dbRole =
        data.role === "Super Admin"
          ? "ADMIN"
          : data.role === "Bus Manager"
            ? "BUS_OPERATOR"
            : data.role === "Hub Operator"
              ? "HUB_OPERATOR"
              : "CONDUCTOR";
      void createStaffUserViaApi({
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone,
        nicNumber: data.nicNumber,
        address: data.address,
        role: dbRole,
        employeeCode: data.employeeCode,
        ntcLicenseNo: data.ntcLicenseNo,
        licenseExpiryDate: data.licenseExpiryDate,
        companyName: data.companyName,
        brNumber: data.brNumber,
        ntcPermitNo: data.ntcPermitNo,
        emergencyPhone: data.emergencyPhone,
      }).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleVerifyCustomer(customerId: string, status: "Verified" | "Rejected") {
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, verificationStatus: status } : c))
    );
    if (apiMode === "live" && getStoredAdminToken()) {
      void verifyCustomerViaApi(
        customerId,
        status === "Verified" ? "VERIFIED" : "REJECTED"
      ).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleToggleCustomerBan(customerId: string) {
    const target = customers.find((c) => c.id === customerId);
    const nextActive = target ? target.status !== "Active" : false;
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? {
              ...c,
              status: c.status === "Active" ? "Banned" : "Active",
              banReason: c.status === "Active" ? "Suspended by Admin moderation" : undefined,
            }
          : c
      )
    );
    if (apiMode === "live" && getStoredAdminToken()) {
      void updateUserActiveViaApi(
        customerId,
        nextActive,
        nextActive ? null : "Suspended by Admin moderation"
      ).catch(() => {});
    }
  }

  function handleToggleUserStatus(userId: string) {
    const target = users.find((u) => u.id === userId);
    const nextActive = target ? target.status !== "Active" : false;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: u.status === "Active" ? "Suspended" : "Active" } : u
      )
    );
    if (apiMode === "live" && getStoredAdminToken()) {
      void updateUserActiveViaApi(userId, nextActive).catch(() => {});
    }
  }

  function handleProcessPayout(payoutId: string) {
    setPayouts((prev) => prev.map((p) => (p.id === payoutId ? { ...p, status: "Paid" } : p)));
    if (apiMode === "live" && getStoredAdminToken()) {
      void paySettlementViaApi(payoutId).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleResolveIncident(incidentId: string) {
    const target = incidents.find((i) => i.id === incidentId);
    setIncidents((prev) => prev.map((i) => (i.id === incidentId ? { ...i, status: "Resolved" } : i)));
    if (apiMode === "live" && getStoredAdminToken() && target?.kind) {
      void resolveIncidentViaApi(target.kind, incidentId).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleSavePricing(nextPricing: AdminPricingConfig) {
    setPricing(nextPricing);
    if (apiMode === "live" && getStoredAdminToken()) {
      void savePricingViaApi(nextPricing).then(syncLiveOverview).catch(() => {});
    }
  }

  function handleMarkAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }

  // --- Full-screen Authentication Screens (01 & 02) ---
  if (activePage === "login") {
    return (
      <>
        <LoginPage
          demoAccount={demoAccount}
          onSignUp={setDemoAccount}
          onApiLogin={
            apiMode === "live"
              ? async (email, password) => {
                  try {
                    const user = await loginAdminViaApi(email, password);
                    await syncLiveOverview();
                    return { ok: true, name: user.displayName };
                  } catch (err) {
                    return {
                      ok: false,
                      error: err instanceof Error ? err.message : "Admin login failed.",
                    };
                  }
                }
              : undefined
          }
          onLoginSuccess={(name) => {
            setAdminName(name);
            setActivePage(destination === "login" || destination === "forgot-password" ? "dashboard" : destination);
          }}
          onForgotPassword={() => setActivePage("forgot-password")}
          onCustomerCare={() => setModal("customer-care")}
        />
        {modal === "customer-care" ? <CustomerCareModal onClose={() => setModal(null)} /> : null}
      </>
    );
  }

  if (activePage === "forgot-password") {
    return (
      <>
        <ForgotPasswordPage
          onBackToLogin={() => setActivePage("login")}
          onCustomerCare={() => setModal("customer-care")}
        />
        {modal === "customer-care" ? <CustomerCareModal onClose={() => setModal(null)} /> : null}
      </>
    );
  }

  // --- Unified Light Sidebar & Top Bar for Screens 03–14 ---
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: activePage === "dashboard", onClick: () => setActivePage("dashboard") },
    { id: "hubs", label: "Hubs", icon: <Building2 className="h-5 w-5" />, active: activePage === "hubs", onClick: () => setActivePage("hubs") },
    { id: "customers", label: "Customers & Ban", icon: <Users className="h-5 w-5" />, active: activePage === "customers", onClick: () => setActivePage("customers") },
    { id: "roles", label: "Users & Roles", icon: <ShieldCheck className="h-5 w-5" />, active: activePage === "roles", onClick: () => setActivePage("roles") },
    { id: "buses-routes", label: "Buses & Routes", icon: <Bus className="h-5 w-5" />, active: activePage === "buses-routes", onClick: () => setActivePage("buses-routes") },
    { id: "parcels", label: "Parcels", icon: <Package className="h-5 w-5" />, active: activePage === "parcels", onClick: () => setActivePage("parcels") },
    { id: "payments", label: "Accounts & Payments", icon: <CreditCard className="h-5 w-5" />, active: activePage === "payments", onClick: () => setActivePage("payments") },
    { id: "complaints", label: "Complaints & Accidents", icon: <AlertTriangle className="h-5 w-5" />, active: activePage === "complaints", onClick: () => setActivePage("complaints") },
    { id: "pricing", label: "Pricing & Tariffs", icon: <Tag className="h-5 w-5" />, active: activePage === "pricing", onClick: () => setActivePage("pricing") },
    { id: "live-map", label: "Live Map", icon: <MapPin className="h-5 w-5" />, active: activePage === "live-map", onClick: () => setActivePage("live-map") },
    { id: "reports", label: "Reports", icon: <FileBarChart2 className="h-5 w-5" />, active: activePage === "reports", onClick: () => setActivePage("reports") },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" />, active: activePage === "settings", onClick: () => setActivePage("settings") },
  ];

  // Three Admin quick action keys paired beside mandatory Notification & Complaint icons.
  const quickActions: TopbarQuickAction[] = [
    { id: "add-hub", label: "Add Hub", icon: <Plus className="h-3.5 w-3.5" />, primary: true, onClick: () => setModal("add-hub") },
    { id: "add-route", label: "Add Route", icon: <Bus className="h-3.5 w-3.5" />, onClick: () => setModal("add-route") },
    { id: "create-role", label: "Create Role", icon: <ShieldCheck className="h-3.5 w-3.5" />, onClick: () => setModal("create-role") },
  ];

  const header = PAGE_HEADERS[activePage];

  return (
    <>
      <PortalLayout
        portalName="Admin Portal"
        pageTitle={header.title}
        pageSubtitle={header.subtitle}
        navItems={navItems}
        quickActions={quickActions}
        userName={adminName}
        userRole="System Administrator"
        onNotificationsClick={() => setModal("notifications")}
        onComplaintsClick={() => setActivePage("complaints")}
        onCustomerCareClick={() => setModal("customer-care")}
      >
        {activePage === "dashboard" ? (
          <DashboardPage
            buses={buses}
            parcels={parcels}
            incidents={incidents}
            selectedBusPlate={selectedBusPlate}
            onSelectBus={(b) => setSelectedBusPlate(b.plateNumber)}
            isSimulating={isSimulating}
            onToggleSimulation={() => setIsSimulating((s) => !s)}
            onOpenIncidents={() => setActivePage("complaints")}
            onOpenFullMap={() => setActivePage("live-map")}
          />
        ) : null}

        {activePage === "hubs" ? (
          <HubsPage hubs={hubs} onOpenAddHub={() => setModal("add-hub")} />
        ) : null}

        {activePage === "customers" ? (
          <CustomersPage
            customers={customers}
            onVerifyCustomer={handleVerifyCustomer}
            onToggleBan={handleToggleCustomerBan}
          />
        ) : null}

        {activePage === "roles" ? (
          <UsersRolesPage
            users={users}
            onOpenCreateUser={() => setModal("create-role")}
            onToggleUserStatus={handleToggleUserStatus}
          />
        ) : null}

        {activePage === "buses-routes" ? (
          <BusesRoutesPage
            buses={buses}
            routes={routes}
            onOpenAddBus={() => setModal("add-bus")}
            onOpenAddRoute={() => setModal("add-route")}
          />
        ) : null}

        {activePage === "parcels" ? <ParcelsPage parcels={parcels} /> : null}

        {activePage === "payments" ? (
          <AccountsPaymentsPage
            conductorRevenue={INITIAL_CONDUCTOR_REVENUE}
            payouts={payouts}
            onProcessPayout={handleProcessPayout}
          />
        ) : null}

        {activePage === "complaints" ? (
          <ComplaintsAccidentsPage
            incidents={incidents}
            onResolveIncident={handleResolveIncident}
          />
        ) : null}

        {activePage === "pricing" ? (
          <PricingPage pricing={pricing} onSavePricing={handleSavePricing} />
        ) : null}

        {activePage === "live-map" ? (
          <LiveMapPage
            buses={buses}
            selectedBusPlate={selectedBusPlate}
            onSelectBus={(b) => setSelectedBusPlate(b.plateNumber)}
            isSimulating={isSimulating}
            onToggleSimulation={() => setIsSimulating((s) => !s)}
          />
        ) : null}

        {activePage === "reports" ? <ReportsPage hubs={hubs} parcels={parcels} /> : null}

        {activePage === "settings" ? <SettingsPage /> : null}
      </PortalLayout>

      {/* The Admin logout action stays below the profile, outside the scrolling menu. */}
      <button
        type="button"
        onClick={handleLogout}
        className="fixed bottom-3 left-3 flex h-10 w-[14.5rem] cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-50 text-sm font-semibold text-red-700 hover:bg-red-100"
      >
        <LogOut className="h-5 w-5" />
        Logout
      </button>

      {/* Interactive Admin Modals */}
      {modal === "add-hub" ? (
        <AddHubModal onClose={() => setModal(null)} onSubmit={handleAddHub} />
      ) : null}
      {modal === "add-route" ? (
        <AddRouteModal onClose={() => setModal(null)} onSubmit={handleAddRoute} />
      ) : null}
      {modal === "add-bus" ? (
        <AddBusModal onClose={() => setModal(null)} onSubmit={handleAddBus} />
      ) : null}
      {modal === "create-role" ? (
        <CreateRoleUserModal onClose={() => setModal(null)} onSubmit={handleCreateRoleUser} />
      ) : null}
      {modal === "notifications" ? (
        <NotificationsModal
          notifications={notifications}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "customer-care" ? (
        <CustomerCareModal onClose={() => setModal(null)} />
      ) : null}
    </>
  );
}
