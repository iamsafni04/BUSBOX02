// Interactive OpenStreetMap Sri Lanka live tracking map displaying real highway corridors, hubs, and directional 3D buses.
import { useMemo } from "react";
import { Navigation, Play, Pause } from "lucide-react";
import {
  SRI_LANKA_ROAD_CORRIDORS,
  SriLankaOsmMap,
  type OsmBusMarker,
  type OsmRoutePolyline,
} from "@busbox/ui";
import type { AdminBus } from "../services/adminData";

interface SriLankaLiveMapProps {
  /** Active buses plotted on authentic Sri Lankan OpenStreetMap GPS coordinates. */
  buses: AdminBus[];
  /** Currently selected bus plate for highlighting and inspection. */
  selectedPlate?: string | null;
  /** Callback fired when an administrator clicks a bus marker. */
  onSelectBus?: (bus: AdminBus) => void;
  /** Whether live road-following GPS playback is active. */
  isSimulating?: boolean;
  /** Toggles smooth bus movement along real Sri Lankan highways. */
  onToggleSimulation?: () => void;
  /** Taller canvas option used on the dedicated Full Live Map screen. */
  tall?: boolean;
}

// Primary island-wide BusBox highway corridors rendered from verified OpenStreetMap OSRM coordinates.
const NETWORK_ROUTES: OsmRoutePolyline[] = SRI_LANKA_ROAD_CORRIDORS.filter((c) =>
  ["moratuwa-colombo", "colombo-kandy", "colombo-batticaloa", "batticaloa-jaffna", "colombo-galle"].includes(c.id)
).map((c) => ({
  id: c.id,
  label: `${c.name} (${c.distanceKm} km)`,
  coordinates: c.coordinates,
  color: "#DC2626",
  weight: c.id === "colombo-galle" ? 3 : 4,
  dashed: c.id === "colombo-galle",
  opacity: 0.85,
}));

/**
 * Renders the interactive OpenStreetMap Sri Lanka corridor map with directional 3D Red Bus markers.
 */
export function SriLankaLiveMap({
  buses,
  selectedPlate,
  onSelectBus,
  isSimulating = false,
  onToggleSimulation,
  tall = false,
}: SriLankaLiveMapProps) {
  const osmBuses: OsmBusMarker[] = useMemo(
    () =>
      buses.map((bus) => ({
        id: bus.id,
        plateNumber: bus.plateNumber,
        label: `${bus.plateNumber} · ${bus.activeParcels}`,
        lat: bus.latitude,
        lng: bus.longitude,
        headingDeg: bus.headingDeg,
        selected: selectedPlate === bus.plateNumber,
        popupHtml: `<div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;">
          <strong>${bus.plateNumber}</strong> (${bus.status})<br/>
          ${bus.routeName}<br/>
          Conductor: ${bus.conductorName}<br/>
          Speed: ${bus.speedKmh} km/h · ${bus.activeParcels} parcels
        </div>`,
      })),
    [buses, selectedPlate]
  );

  return (
    <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      {/* Map Header Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
            <Navigation className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Live Sri Lanka OpenStreetMap Corridor Network
            </h2>
            <p className="text-xs text-[#6B7280]">
              Real A1 / A2 / A6 / A9 / A11 / E01 highway coordinates · click any bus for telemetry
            </p>
          </div>
        </div>

        {onToggleSimulation ? (
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              isSimulating
                ? "bg-[#DC2626] text-white"
                : "bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
            }`}
          >
            {isSimulating ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isSimulating ? "Pause Live GPS" : "Simulate Live GPS"}</span>
          </button>
        ) : null}
      </div>

      {/* Real OpenStreetMap Leaflet Map */}
      <SriLankaOsmMap
        routes={NETWORK_ROUTES}
        buses={osmBuses}
        onSelectBusId={(busId) => {
          const found = buses.find((b) => b.id === busId);
          if (found) onSelectBus?.(found);
        }}
        heightClass={tall ? "h-[580px]" : "h-[460px]"}
      />

      {/* Compact Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-[#6B7280]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
          Verified OSM Highway Corridors &amp; BusBox Hubs
        </span>
        <span>3D Bus follows exact road bearing on OpenStreetMap tiles</span>
      </div>
    </div>
  );
}
