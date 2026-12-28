// Buses & Routes Management screen matching Figma 07 — Admin Buses & Routes (with Add Bus & Add Route).
import { useState } from "react";
import { Bus, MapPin, Plus, Route } from "lucide-react";
import { Button, KpiCard, LiveBusMarker, StatusBadge } from "@busbox/ui";
import type { AdminBus, AdminRoute } from "../services/adminData";

interface BusesRoutesPageProps {
  buses: AdminBus[];
  routes: AdminRoute[];
  onOpenAddBus: () => void;
  onOpenAddRoute: () => void;
}

/**
 * Gives the Admin full visibility and creation controls over partner buses and Sri Lankan inter-city routes.
 */
export function BusesRoutesPage({
  buses,
  routes,
  onOpenAddBus,
  onOpenAddRoute,
}: BusesRoutesPageProps) {
  const [tab, setTab] = useState<"buses" | "routes">("buses");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Registered Buses" value={buses.length} helper="Approved partner fleet" icon={<Bus className="h-5 w-5" />} />
        <KpiCard label="Active Corridors" value={routes.length} helper="Inter-city hub connections" icon={<Route className="h-5 w-5" />} />
        <KpiCard
          label="Parcels Onboard Now"
          value={buses.reduce((s, b) => s + b.activeParcels, 0)}
          helper="Live custody across fleet"
          icon={<MapPin className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("buses")}
              className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                tab === "buses" ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
              }`}
            >
              Partner Buses ({buses.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("routes")}
              className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                tab === "routes" ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
              }`}
            >
              Added Routes ({routes.length})
            </button>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={onOpenAddRoute}>
              Add Route
            </Button>
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={onOpenAddBus}>
              Add Bus
            </Button>
          </div>
        </div>

        {tab === "buses" ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                  <th className="py-3 pr-4">Bus &amp; Heading</th>
                  <th className="py-3 pr-4">Operator</th>
                  <th className="py-3 pr-4">Assigned Route</th>
                  <th className="py-3 pr-4">Conductor</th>
                  <th className="py-3 pr-4">Load / Capacity</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {buses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[#6B7280]">
                      No buses registered in Supabase yet. Click <strong>Add Bus</strong> to register one.
                    </td>
                  </tr>
                ) : (
                  buses.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 pr-4">
                        <LiveBusMarker headingDeg={b.headingDeg} label={b.plateNumber} size={32} />
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#111827]">{b.operatorName}</td>
                      <td className="py-3.5 pr-4 text-xs font-semibold text-[#374151]">{b.routeName}</td>
                      <td className="py-3.5 pr-4 text-xs text-[#4B5563]">{b.conductorName}</td>
                      <td className="py-3.5 pr-4 text-xs font-semibold text-[#111827]">
                        {b.activeParcels} boxes · {b.capacityKg} kg max
                      </td>
                      <td className="py-3.5">
                        <StatusBadge
                          label={b.status}
                          tone={b.status === "On Route" ? "green" : b.status === "At Hub" ? "blue" : "red"}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {routes.length === 0 ? (
              <div className="col-span-full rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-8 text-center text-xs text-[#6B7280]">
                No routes registered in Supabase yet. Click <strong>Add Route</strong> to create a corridor.
              </div>
            ) : (
              routes.map((rt) => (
                <div key={rt.id} className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-[#DC2626]">{rt.routeCode}</span>
                      <h3 className="text-sm font-bold text-[#111827]">
                        {rt.origin} → {rt.destination}
                      </h3>
                      <p className="text-xs text-[#6B7280]">
                        {rt.distanceKm} km · {rt.activeBuses} scheduled buses
                      </p>
                    </div>
                    <StatusBadge label={rt.status} tone="green" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rt.stops.map((stop) => (
                      <span
                        key={stop}
                        className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151]"
                      >
                        {stop}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
