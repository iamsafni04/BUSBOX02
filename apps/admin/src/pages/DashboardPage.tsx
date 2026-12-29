// Admin Home Dashboard matching Figma 03 — Admin Home Dashboard with 5 Parcel KPIs and Live Sri Lanka Map.
import { AlertTriangle, Bus, CheckCircle2, MapPin, Package, PlusCircle, Truck } from "lucide-react";
import { KpiCard, StatusBadge } from "@busbox/ui";
import { SriLankaLiveMap } from "../components/SriLankaLiveMap";
import type { AdminBus, AdminIncident, AdminParcel } from "../services/adminData";

interface DashboardPageProps {
  buses: AdminBus[];
  parcels: AdminParcel[];
  incidents: AdminIncident[];
  selectedBusPlate: string | null;
  onSelectBus: (bus: AdminBus) => void;
  isSimulating: boolean;
  onToggleSimulation: () => void;
  onOpenIncidents: () => void;
  onOpenFullMap: () => void;
}

/**
 * Renders the main Admin overview with 5 parcel pipeline counters, live Sri Lanka corridor map, and active fleet sidebar.
 */
export function DashboardPage({
  buses,
  parcels,
  incidents,
  selectedBusPlate,
  onSelectBus,
  isSimulating,
  onToggleSimulation,
  onOpenIncidents,
  onOpenFullMap,
}: DashboardPageProps) {
  // Compute exact real-time parcel counts directly from live Supabase records.
  const totalParcels = parcels.length;
  const createdCount = parcels.filter((p) => p.status === "BOOKED").length;
  const pickedUpCount = parcels.filter((p) => p.status === "PICKED_UP_ROADSIDE" || p.status === "AT_ORIGIN_HUB").length;
  const inTransitCount = parcels.filter((p) => p.status === "IN_TRANSIT" || p.status === "AT_TRANSFER_HUB").length;
  const deliveredCount = parcels.filter((p) => p.status === "DELIVERED").length;

  const urgentIncidents = incidents.filter((i) => i.status !== "Resolved");

  return (
    <div className="space-y-6">
      {/* Five Parcel Pipeline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Total Parcels" value={totalParcels} helper="All hubs & corridors" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Created" value={createdCount} helper="New customer bookings" icon={<PlusCircle className="h-5 w-5" />} />
        <KpiCard label="Picked Up" value={pickedUpCount} helper="Roadside & origin hub" icon={<Truck className="h-5 w-5" />} />
        <KpiCard label="In Transit" value={inTransitCount} helper="Active on route buses" icon={<Bus className="h-5 w-5" />} />
        <KpiCard label="Delivered" value={deliveredCount} helper="OTP & Hub verified" icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      {/* Main Grid: Sri Lanka Live Map (left) + Live Fleet & Urgent Alerts (right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <SriLankaLiveMap
            buses={buses}
            selectedPlate={selectedBusPlate}
            onSelectBus={onSelectBus}
            isSimulating={isSimulating}
            onToggleSimulation={onToggleSimulation}
          />
        </div>

        <div className="space-y-5 xl:col-span-4">
          {/* Live Fleet List */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111827]">Live Fleet Telemetry</h3>
              <button
                type="button"
                onClick={onOpenFullMap}
                className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                Full Map →
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {buses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-4 text-center text-xs text-[#6B7280]">
                  No buses registered yet. Add a bus from Buses &amp; Routes to track live telemetry.
                </div>
              ) : (
                buses.slice(0, 4).map((bus) => {
                  const isSelected = selectedBusPlate === bus.plateNumber;
                  return (
                    <button
                      key={bus.id}
                      type="button"
                      onClick={() => onSelectBus(bus)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[#DC2626] bg-[#FEF2F2]"
                          : "border-[#E5E7EB] bg-[#F8FAFC] hover:border-red-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-[#111827]">{bus.plateNumber}</span>
                          <StatusBadge label={`${bus.activeParcels} boxes`} tone="red" />
                        </div>
                        <div className="mt-1 truncate text-xs font-medium text-[#374151]">{bus.routeName}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B7280]">
                          <MapPin className="h-3 w-3 text-[#DC2626]" />
                          <span className="truncate">{bus.currentLocation}</span>
                        </div>
                      </div>
                      <div className="text-right text-xs font-bold text-[#111827]">
                        {bus.speedKmh} km/h
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Conductor Accidents & Complaints Feed */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
                <h3 className="text-sm font-bold text-[#111827]">Active Alerts &amp; Accidents</h3>
              </div>
              <button
                type="button"
                onClick={onOpenIncidents}
                className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                Manage →
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {urgentIncidents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-4 text-center text-xs text-[#6B7280]">
                  No open accidents, complaints, or exceptions.
                </div>
              ) : (
                urgentIncidents.slice(0, 3).map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-xl border border-amber-200 bg-amber-50/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge
                        label={inc.type}
                        tone={inc.type === "Conductor Accident" ? "red" : "amber"}
                      />
                      <span className="text-[11px] text-[#6B7280]">{inc.reportedAt}</span>
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-[#111827]">{inc.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#4B5563]">
                      {inc.location} · {inc.reporter}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
