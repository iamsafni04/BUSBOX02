// BusBox Bus Management Portal (owned by Atheef) connected to live Supabase fleet tables.
import { useEffect, useState } from "react";
import { Bus, CalendarClock, LayoutDashboard, MapPin, Plus, Route, Settings, Users, Wrench } from "lucide-react";
import { KpiCard, LiveBusMarker, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { supabase } from "./services/busSupabase";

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

/**
 * Root Bus Management portal wired to live Supabase fleet tables with zero hardcoded demo counts.
 */
export function App() {
  const [buses, setBuses] = useState<LiveBusRow[]>([]);
  const [trips, setTrips] = useState<LiveTripRow[]>([]);
  const [hubCount, setHubCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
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
  }, []);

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
    { id: "live-map", label: "Live Fleet", icon: <MapPin className="h-3.5 w-3.5" /> },
  ];

  const activeTripsCount = trips.filter((t) => ["SCHEDULED", "ON_ROUTE", "AT_HUB"].includes(t.status)).length;

  return (
    <PortalLayout
      portalName="Bus Management"
      pageTitle="Fleet Operator Dashboard"
      pageSubtitle="Live fleet telemetry connected to shared BusBox Supabase database"
      navItems={navItems}
      quickActions={quickActions}
      userName="Atheef"
      userRole="Fleet Operations Manager"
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
