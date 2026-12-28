// Root BusBox Admin Portal application wiring all screens, Bus Management & Conductors provisioning, OpenStreetMap, and live Supabase state.
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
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
  UserCheck,
  Users,
} from "lucide-react";
import {
  PortalLayout,
  SRI_LANKA_ROAD_CORRIDORS,
  computeRoadBearingDeg,
  findRoadCorridor,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";
import {
  DEFAULT_PRICING,
  type AdminBus,
  type AdminBusOperator,
  type AdminCustomer,
  type AdminHub,
  type AdminIncident,
  type AdminNotification,
  type AdminParcel,
  type AdminPayout,
  type AdminPricingConfig,
  type AdminRoute,
  type AdminUserRole,
  type ConductorRevenueRow,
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
  updateBusOperatorStatusViaApi,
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
import { BusManagementPage } from "./pages/BusManagementPage";
import { ConductorsPage } from "./pages/ConductorsPage";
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
  | "bus-management"
  | "conductors"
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
  dashboard: { title: "Admin Home Dashboard", subtitle: "Live Sri Lanka OpenStreetMap corridors, parcel pipeline & urgent alerts" },
  hubs: { title: "Hubs & Hub Operators", subtitle: "Register regional hubs and provision Hub Operator login emails & passwords" },
  "bus-management": { title: "Bus Management Users", subtitle: "Provision bus.busbox.lk operator logins, BR & NTC permits, and approvals" },
  conductors: { title: "Conductors", subtitle: "Provision conductor.busbox.lk logins, NTC licenses, and commission tracking" },
  customers: { title: "Customers & Ban Control", subtitle: "Review NIC/BR KYC verification, manage COD balances, and ban accounts" },
  roles: { title: "All Users & Roles", subtitle: "Unified governance across Super Admin, Hub, Bus Management & Conductors" },
  "buses-routes": { title: "Buses & Routes", subtitle: "Partner inter-city buses and scheduled Sri Lankan highway corridors" },
  parcels: { title: "Parcels Ledger", subtitle: "Track every parcel from Booking Number to verified OTP delivery" },
  payments: { title: "Accounts & Payments", subtitle: "Conductor revenue, conductor payouts, and COD customer settlements" },
  complaints: { title: "Complaints, Accidents & Care", subtitle: "Roadside accident response, customer disputes & care desk" },
  pricing: { title: "Pricing & Tariffs", subtitle: "Configure base fares, weight rates, transfer fees & commission shares" },
  "live-map": { title: "Live Sri Lanka Map", subtitle: "Real-time OpenStreetMap directional bus tracking across all corridors" },
  reports: { title: "Reports & Analytics", subtitle: "Live corridor earnings, delivery KPIs, and downloadable CSV exports" },
  settings: { title: "System Settings", subtitle: "QR HMAC security, receiver OTP policies, and alert rules" },
};

const VALID_ADMIN_PAGES: AdminPageId[] = [
  "login",
  "forgot-password",
  "dashboard",
  "hubs",
  "bus-management",
  "conductors",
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

function getInitialAdminPage(): AdminPageId {
  const param = new URLSearchParams(window.location.search).get("page") as AdminPageId | null;
  return param && VALID_ADMIN_PAGES.includes(param) ? param : "dashboard";
}

/**
 * Main BusBox Admin Portal component managing navigation across all screens and live shared Supabase state.
 */
export function App() {
  const [destination, setDestination] = useState(getInitialAdminPage);
  const [activePage, setActivePage] = useState<AdminPageId>(
    destination === "forgot-password" ? "forgot-password" : "login"
  );
  const [demoAccount, setDemoAccount] = useState<DemoAdmin>();
  const [adminName, setAdminName] = useState("Ahamed");
  const [apiMode, setApiMode] = useState<"checking" | "live" | "demo">("checking");
  const [banner, setBanner] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  function showBanner(tone: "success" | "error", text: string) {
    setBanner({ tone, text });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }

  function handleLogout() {
    setStoredAdminToken(null);
    setIsSimulating(false);
    setModal(null);
    setDestination("dashboard");
    window.history.replaceState(null, "", window.location.pathname);
    setActivePage("login");
  }

  // Live frontend state hydrated exclusively from the shared Supabase API (zero hardcoded dummy records).
  const [hubs, setHubs] = useState<AdminHub[]>([]);
  const [busOperators, setBusOperators] = useState<AdminBusOperator[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [users, setUsers] = useState<AdminUserRole[]>([]);
  const [buses, setBuses] = useState<AdminBus[]>([]);
  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [parcels, setParcels] = useState<AdminParcel[]>([]);
  const [payouts, setPayouts] = useState<AdminPayout[]>([]);
  const [conductorRevenue, setConductorRevenue] = useState<ConductorRevenueRow[]>([]);
  const [incidents, setIncidents] = useState<(AdminIncident & { kind?: "complaint" | "breakdown" | "exception" })[]>([]);
  const [pricing, setPricing] = useState<AdminPricingConfig>(DEFAULT_PRICING);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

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
      setHubs(live.hubs ?? []);
      setBusOperators(live.busOperators ?? []);
      setCustomers(live.customers ?? []);
      setUsers(live.users ?? []);
      setBuses(live.buses ?? []);
      setRoutes(live.routes ?? []);
      setParcels(live.parcels ?? []);
      setPayouts(live.payouts ?? []);
      setConductorRevenue(live.conductorRevenue ?? []);
      setIncidents(live.incidents ?? []);
      if (live.pricing) setPricing(live.pricing);
      setNotifications(live.notifications ?? []);
      setSelectedBusPlate((prev) => prev ?? live.buses?.[0]?.plateNumber ?? null);
    } catch {
      // Leave current state untouched if the token expired or API is temporarily unreachable.
    }
  }

  const [selectedBusPlate, setSelectedBusPlate] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Active modal state + preset staff role when opening CreateRoleUserModal from dedicated screens.
  const [modal, setModal] = useState<
    null | "add-hub" | "add-route" | "add-bus" | "create-role" | "notifications" | "customer-care"
  >(null);
  const [createRolePreset, setCreateRolePreset] = useState<AdminUserRole["role"]>("Hub Operator");

  function openCreateStaffModal(preset: AdminUserRole["role"]) {
    setCreateRolePreset(preset);
    setModal("create-role");
  }

  // Smoothly drives buses along authentic OpenStreetMap Sri Lankan highway coordinates with exact road bearing rotation.
  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => {
      setBuses((prev) =>
        prev.map((bus, busIdx) => {
          const [orig, dest] = bus.routeName.split(/→|->|-/).map((s) => s.trim());
          const corridor =
            findRoadCorridor(orig, dest) ??
            SRI_LANKA_ROAD_CORRIDORS[busIdx % SRI_LANKA_ROAD_CORRIDORS.length];
          const pts = corridor.coordinates;
          if (pts.length < 2) return bus;
          const nextIdx = ((bus.roadStepIndex ?? 0) + 1) % (pts.length - 1);
          const currentPt = pts[nextIdx];
          const lookAheadPt = pts[Math.min(pts.length - 1, nextIdx + 1)];
          return {
            ...bus,
            status: "On Route",
            speedKmh: bus.speedKmh > 0 ? bus.speedKmh : 52,
            latitude: currentPt[0],
            longitude: currentPt[1],
            roadStepIndex: nextIdx,
            headingDeg: computeRoadBearingDeg(currentPt, lookAheadPt),
          };
        })
      );
    }, 900);
    return () => window.clearInterval(timer);
  }, [isSimulating]);

  // --- Interactive Live Admin Actions (Backed Directly by Shared Supabase API) ---

  async function handleAddHub(data: {
    code: string;
    name: string;
    city: string;
    province: string;
    managerName: string;
    phone: string;
    dailyCapacity: number;
    managerEmail: string;
    managerPassword: string;
    managerNic: string;
    employeeCode?: string;
  }) {
    await createHubViaApi(data);
    await syncLiveOverview();
    setActivePage("hubs");
    showBanner("success", `Hub ${data.code} created & Hub Operator login (${data.managerEmail}) provisioned.`);
  }

  async function handleAddRoute(data: {
    routeCode: string;
    origin: string;
    destination: string;
    stops: string[];
    distanceKm: number;
  }) {
    await createRouteViaApi({
      name: `${data.origin} → ${data.destination}`,
      stops: data.stops,
    });
    await syncLiveOverview();
    setActivePage("buses-routes");
    showBanner("success", `Route ${data.origin} → ${data.destination} saved to Supabase.`);
  }

  async function handleAddBus(data: {
    plateNumber: string;
    operatorId?: string;
    parcelCapacity: number;
  }) {
    await createBusViaApi({
      plateNumber: data.plateNumber,
      parcelCapacity: data.parcelCapacity,
      operatorId: data.operatorId,
    });
    await syncLiveOverview();
    setActivePage("buses-routes");
    showBanner("success", `Bus ${data.plateNumber} registered in Supabase.`);
  }

  async function handleCreateRoleUser(data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    nicNumber: string;
    address: string;
    role: AdminUserRole["role"];
    hubId?: string;
    employeeCode?: string;
    ntcLicenseNo?: string;
    licenseExpiryDate?: string;
    companyName?: string;
    brNumber?: string;
    ntcPermitNo?: string;
    emergencyPhone?: string;
  }) {
    const dbRole =
      data.role === "Super Admin"
        ? "ADMIN"
        : data.role === "Bus Manager"
          ? "BUS_OPERATOR"
          : data.role === "Hub Operator"
            ? "HUB_OPERATOR"
            : "CONDUCTOR";

    await createStaffUserViaApi({
      name: data.name,
      email: data.email,
      password: data.password,
      phone: data.phone,
      nicNumber: data.nicNumber,
      address: data.address,
      role: dbRole,
      hubId: data.hubId,
      employeeCode: data.employeeCode,
      ntcLicenseNo: data.ntcLicenseNo,
      licenseExpiryDate: data.licenseExpiryDate,
      companyName: data.companyName,
      brNumber: data.brNumber,
      ntcPermitNo: data.ntcPermitNo,
      emergencyPhone: data.emergencyPhone,
    });
    await syncLiveOverview();
    if (data.role === "Bus Manager") setActivePage("bus-management");
    else if (data.role === "Conductor") setActivePage("conductors");
    else if (data.role === "Hub Operator") setActivePage("hubs");
    else setActivePage("roles");
    showBanner("success", `${data.role} account created (${data.email}). Ready to sign in.`);
  }

  function handleUpdateBusOperatorApproval(operatorId: string, approvalStatus: "APPROVED" | "SUSPENDED") {
    void updateBusOperatorStatusViaApi(operatorId, approvalStatus)
      .then(async () => {
        await syncLiveOverview();
        showBanner("success", `Bus operator status updated to ${approvalStatus}.`);
      })
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Update failed."));
  }

  function handleVerifyCustomer(customerId: string, status: "Verified" | "Rejected") {
    void verifyCustomerViaApi(customerId, status === "Verified" ? "VERIFIED" : "REJECTED")
      .then(async () => {
        await syncLiveOverview();
        showBanner("success", `Customer KYC status set to ${status}.`);
      })
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "KYC update failed."));
  }

  function handleToggleCustomerBan(customerId: string) {
    const target = customers.find((c) => c.id === customerId);
    const nextActive = target ? target.status !== "Active" : false;
    void updateUserActiveViaApi(customerId, nextActive, nextActive ? null : "Suspended by Admin moderation")
      .then(syncLiveOverview)
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Failed to update customer."));
  }

  function handleToggleUserStatus(userId: string) {
    const target = users.find((u) => u.id === userId);
    const nextActive = target ? target.status !== "Active" : false;
    void updateUserActiveViaApi(userId, nextActive)
      .then(syncLiveOverview)
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Failed to update user status."));
  }

  function handleProcessPayout(payoutId: string) {
    void paySettlementViaApi(payoutId)
      .then(syncLiveOverview)
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Payout settlement failed."));
  }

  function handleResolveIncident(incidentId: string) {
    const target = incidents.find((i) => i.id === incidentId);
    if (!target?.kind) return;
    void resolveIncidentViaApi(target.kind, incidentId)
      .then(syncLiveOverview)
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Could not resolve incident."));
  }

  function handleSavePricing(nextPricing: AdminPricingConfig) {
    setPricing(nextPricing);
    void savePricingViaApi(nextPricing)
      .then(syncLiveOverview)
      .catch((err) => showBanner("error", err instanceof Error ? err.message : "Could not save tariff rules."));
  }

  function handleMarkAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }

  // --- Full-screen Authentication Screens ---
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

  // --- Unified Light Sidebar & Top Bar ---
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: activePage === "dashboard", onClick: () => setActivePage("dashboard") },
    { id: "hubs", label: "Hubs & Operators", icon: <Building2 className="h-5 w-5" />, active: activePage === "hubs", onClick: () => setActivePage("hubs") },
    { id: "bus-management", label: "Bus Management", icon: <Briefcase className="h-5 w-5" />, active: activePage === "bus-management", onClick: () => setActivePage("bus-management") },
    { id: "conductors", label: "Conductors", icon: <UserCheck className="h-5 w-5" />, active: activePage === "conductors", onClick: () => setActivePage("conductors") },
    { id: "customers", label: "Customers & Ban", icon: <Users className="h-5 w-5" />, active: activePage === "customers", onClick: () => setActivePage("customers") },
    { id: "roles", label: "All Users & Roles", icon: <ShieldCheck className="h-5 w-5" />, active: activePage === "roles", onClick: () => setActivePage("roles") },
    { id: "buses-routes", label: "Buses & Routes", icon: <Bus className="h-5 w-5" />, active: activePage === "buses-routes", onClick: () => setActivePage("buses-routes") },
    { id: "parcels", label: "Parcels", icon: <Package className="h-5 w-5" />, active: activePage === "parcels", onClick: () => setActivePage("parcels") },
    { id: "payments", label: "Accounts & Payments", icon: <CreditCard className="h-5 w-5" />, active: activePage === "payments", onClick: () => setActivePage("payments") },
    { id: "complaints", label: "Complaints & Accidents", icon: <AlertTriangle className="h-5 w-5" />, active: activePage === "complaints", onClick: () => setActivePage("complaints") },
    { id: "pricing", label: "Pricing & Tariffs", icon: <Tag className="h-5 w-5" />, active: activePage === "pricing", onClick: () => setActivePage("pricing") },
    { id: "live-map", label: "Live Map", icon: <MapPin className="h-5 w-5" />, active: activePage === "live-map", onClick: () => setActivePage("live-map") },
    { id: "reports", label: "Reports", icon: <FileBarChart2 className="h-5 w-5" />, active: activePage === "reports", onClick: () => setActivePage("reports") },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" />, active: activePage === "settings", onClick: () => setActivePage("settings") },
  ];

  // Three Admin quick action keys: Add Hub (+Login), Add Bus Manager (+Login), Add Conductor (+Login).
  const quickActions: TopbarQuickAction[] = [
    { id: "add-hub", label: "Add Hub", icon: <Plus className="h-3.5 w-3.5" />, primary: true, onClick: () => setModal("add-hub") },
    { id: "add-bus-user", label: "Add Bus User", icon: <Briefcase className="h-3.5 w-3.5" />, onClick: () => openCreateStaffModal("Bus Manager") },
    { id: "add-conductor", label: "Add Conductor", icon: <UserCheck className="h-3.5 w-3.5" />, onClick: () => openCreateStaffModal("Conductor") },
  ];

  const header = PAGE_HEADERS[activePage];
  const conductorUsers = users.filter((u) => u.role === "Conductor");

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
        {banner ? (
          <div
            role="status"
            className={`mb-4 rounded-xl border px-4 py-3 text-xs font-semibold ${
              banner.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-[#FEF2F2] text-[#B91C1C]"
            }`}
          >
            {banner.text}
          </div>
        ) : null}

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
          <HubsPage
            hubs={hubs}
            onOpenAddHub={() => setModal("add-hub")}
            onOpenAddHubOperator={() => openCreateStaffModal("Hub Operator")}
          />
        ) : null}

        {activePage === "bus-management" ? (
          <BusManagementPage
            operators={busOperators}
            onOpenAddBusOperator={() => openCreateStaffModal("Bus Manager")}
            onUpdateApproval={handleUpdateBusOperatorApproval}
          />
        ) : null}

        {activePage === "conductors" ? (
          <ConductorsPage
            conductors={conductorUsers}
            conductorRevenue={conductorRevenue}
            onOpenAddConductor={() => openCreateStaffModal("Conductor")}
            onToggleConductorStatus={handleToggleUserStatus}
          />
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
            onOpenCreateUser={() => openCreateStaffModal("Hub Operator")}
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
            conductorRevenue={conductorRevenue}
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
        <AddBusModal operators={busOperators} onClose={() => setModal(null)} onSubmit={handleAddBus} />
      ) : null}
      {modal === "create-role" ? (
        <CreateRoleUserModal
          hubs={hubs}
          initialRole={createRolePreset}
          onClose={() => setModal(null)}
          onSubmit={handleCreateRoleUser}
        />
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
