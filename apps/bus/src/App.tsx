// BusBox Bus Management Portal (owned by Atheef) with Admin-provisioned authentication, live Supabase fleet tables & OpenStreetMap.
import { useEffect, useMemo, useState } from "react";
import { Bus, CalendarClock, LayoutDashboard, LogOut, MapPin, Phone, Plus, Route, Settings, Users, Wrench, X } from "lucide-react";
import {
  KpiCard,
  LiveBusMarker,
  PortalLayout,
  SRI_LANKA_HUBS,
  SRI_LANKA_ROAD_CORRIDORS,
  SriLankaOsmMap,
  type OsmBusMarker,
  type OsmRoutePolyline,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";
import { supabase } from "./services/busSupabase";
import {
  restoreBusOperatorSession,
  signOutBusOperator,
  type BusOperatorSession,
} from "./services/busAuth";
import { BusLoginPage } from "./pages/BusLoginPage";
import { BusForgotPasswordPage } from "./pages/BusForgotPasswordPage";

interface LiveBusRow {
  id: string;
  plate_number: string;
  parcel_capacity: number;
}

interface LiveTripRow {
  id: string;
  trip_number: string;
  status: string;
}

const FLEET_CORRIDORS: OsmRoutePolyline[] = SRI_LANKA_ROAD_CORRIDORS.filter((c) =>
  ["moratuwa-colombo", "colombo-kandy", "colombo-batticaloa", "batticaloa-jaffna", "colombo-galle"].includes(c.id)
).map((c) => ({
  id: c.id,
  label: `${c.name} (${c.distanceKm} km)`,
  coordinates: c.coordinates,
  color: "#DC2626",
  weight: 3.5,
}));

/**
 * Root Bus Management portal enforcing Admin-provisioned BUS_OPERATOR sign-in and live Supabase fleet telemetry.
 */
export function App() {
  const [session, setSession] = useState<BusOperatorSession | null>(null);
  const [authView, setAuthView] = useState<"login" | "forgot">("login");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [careOpen, setCareOpen] = useState(false);

  const [buses, setBuses] = useState<LiveBusRow[]>([]);
  const [trips, setTrips] = useState<LiveTripRow[]>([]);
  const [hubCount, setHubCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    restoreBusOperatorSession()
      .then((restored) => {
        if (active) {
          setSession(restored);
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

  useEffect(() => {
    if (!session || !supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([
      supabase.from("buses").select("id, plate_number, parcel_capacity").order("created_at", { ascending: false }),
      supabase.from("trips").select("id, trip_number, status").order("departure_at", { ascending: false }),
      supabase.from("hubs").select("id", { count: "exact", head: true }),
      supabase.from("trip_assignments").select("id", { count: "exact", head: true }),
    ])
      .then(([busesRes, tripsRes, hubsRes, assignRes]) => {
        if (!active) return;
        setBuses((busesRes.data ?? []) as LiveBusRow[]);
        setTrips((tripsRes.data ?? []) as LiveTripRow[]);
        setHubCount(hubsRes.count ?? 0);
        setAssignmentCount(assignRes.count ?? 0);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session]);

  const osmFleetBuses: OsmBusMarker[] = useMemo(
    () =>
      buses.map((bus, idx) => {
        const hub = SRI_LANKA_HUBS[idx % SRI_LANKA_HUBS.length];
        return {
          id: bus.id,
          plateNumber: bus.plate_number,
          label: `${bus.plate_number} (${bus.parcel_capacity} slots)`,
          lat: hub.lat,
          lng: hub.lng,
          headingDeg: 45,
        };
      }),
    [buses]
  );

  async function handleSignOut() {
    await signOutBusOperator();
    setSession(null);
    setAuthView("login");
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm font-semibold text-[#6B7280]">
        Verifying Bus Management session...
      </div>
    );
  }

  if (!session) {
    return (
      <>
        {authView === "forgot" ? (
          <BusForgotPasswordPage
            onBackToLogin={() => setAuthView("login")}
            onCustomerCare={() => setCareOpen(true)}
          />
        ) : (
          <BusLoginPage
            onLoginSuccess={(s) => setSession(s)}
            onForgotPassword={() => setAuthView("forgot")}
            onCustomerCare={() => setCareOpen(true)}
          />
        )}
        {careOpen ? (
          <div className="fixed right-6 bottom-20 z-50 w-80 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">BusBox Customer Care</h3>
                <p className="text-xs text-emerald-600">24/7 Fleet Support Desk</p>
              </div>
              <button type="button" onClick={() => setCareOpen(false)} className="cursor-pointer rounded-lg p-1 text-[#6B7280] hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs text-[#6B7280]">
              <p className="rounded-xl bg-[#FEF2F2] p-3 text-[#111827]">
                Need your Bus Management login credentials? Contact BusBox Admin or call our hotline.
              </p>
              <div className="flex items-center gap-2 font-semibold text-[#DC2626]">
                <Phone className="h-4 w-4" />
                <span>+94 11 700 2879</span>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "buses", label: "Bus Management", icon: <Bus className="h-5 w-5" /> },
    { id: "schedules", label: "Schedules", icon: <CalendarClock className="h-5 w-5" /> },
    { id: "conductors", label: "Conductors", icon: <Users className="h-5 w-5" /> },
    { id: "routes", label: "Routes & Stops", icon: <Route className="h-5 w-5" /> },
    { id: "live-monitoring", label: "Live Monitoring", icon: <MapPin className="h-5 w-5" /> },
    { id: "maintenance", label: "Maintenance", icon: <Wrench className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "register-bus", label: "Register Bus", icon: <Plus className="h-3.5 w-3.5" />, primary: true },
    { id: "assign-trip", label: "Assign Trip", icon: <CalendarClock className="h-3.5 w-3.5" /> },
    { id: "sign-out", label: "Sign Out", icon: <LogOut className="h-3.5 w-3.5" />, onClick: handleSignOut },
  ];

  const activeTripsCount = trips.filter((t) => ["SCHEDULED", "ON_ROUTE", "AT_HUB"].includes(t.status)).length;

  return (
    <PortalLayout
      portalName="Bus Management"
      pageTitle="Fleet Operator Dashboard"
      pageSubtitle={`${session.companyName}${session.ntcPermitNo ? ` · Permit ${session.ntcPermitNo}` : ""}`}
      navItems={navItems}
      quickActions={quickActions}
      userName={session.name}
      userRole={session.companyName}
      onCustomerCareClick={() => setCareOpen((o) => !o)}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Registered Buses"
          value={loading ? "…" : buses.length}
          helper={buses.length ? `${buses.reduce((s, b) => s + b.parcel_capacity, 0)} total parcel slots` : "No buses registered yet"}
          icon={<Bus className="h-5 w-5" />}
        />
        <KpiCard
          label="Active Trips"
          value={loading ? "…" : activeTripsCount}
          helper={`${hubCount} shared BusBox hubs online`}
          icon={<Route className="h-5 w-5" />}
        />
        <KpiCard
          label="Trip Assignments"
          value={loading ? "…" : assignmentCount}
          helper="Live bus & conductor pairings"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-[#111827]">Live Sri Lanka OpenStreetMap Fleet Corridors</h3>
          <p className="text-xs text-[#6B7280]">Authentic Sri Lankan A1 / A2 / A6 / A9 / A11 / E01 highway coordinates</p>
        </div>
        <SriLankaOsmMap routes={FLEET_CORRIDORS} buses={osmFleetBuses} heightClass="h-[380px]" />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h3 className="text-sm font-bold text-[#111827]">Live Registered Fleet</h3>
        {buses.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-4 text-xs text-[#6B7280]">
            No buses registered in Supabase yet. Register a bus from Admin Portal or Bus Management to view it live here.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {buses.map((bus) => (
              <div
                key={bus.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3"
              >
                <LiveBusMarker direction="NE" label={`${bus.plate_number} · Capacity ${bus.parcel_capacity} parcels`} />
                <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-bold text-[#DC2626]">
                  Live in Supabase
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
