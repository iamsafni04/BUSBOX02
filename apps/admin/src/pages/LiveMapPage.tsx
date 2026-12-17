// Full-screen Sri Lanka Live Map matching Figma 12 — Admin Live Map (Full) with bus telemetry inspector.
import { Bus, Gauge, MapPin, Package, User } from "lucide-react";
import { LiveBusMarker, StatusBadge } from "@busbox/ui";
import { SriLankaLiveMap } from "../components/SriLankaLiveMap";
import type { AdminBus } from "../services/adminData";

interface LiveMapPageProps {
  buses: AdminBus[];
  selectedBusPlate: string | null;
  onSelectBus: (bus: AdminBus) => void;
  isSimulating: boolean;
  onToggleSimulation: () => void;
}

/**
 * Full-height live tracking map with interactive directional 3D bus markers and right-hand telemetry panel.
 */
export function LiveMapPage({
  buses,
  selectedBusPlate,
  onSelectBus,
  isSimulating,
  onToggleSimulation,
}: LiveMapPageProps) {
  const activeBus = buses.find((b) => b.plateNumber === selectedBusPlate) || buses[0];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="xl:col-span-8">
        <SriLankaLiveMap
          buses={buses}
          selectedPlate={activeBus?.plateNumber}
          onSelectBus={onSelectBus}
          isSimulating={isSimulating}
          onToggleSimulation={onToggleSimulation}
          tall
        />
      </div>

      <div className="space-y-5 xl:col-span-4">
        {activeBus ? (
          <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase text-[#DC2626]">Selected Bus Telemetry</span>
              <StatusBadge label={activeBus.status} tone={activeBus.status === "On Route" ? "green" : "blue"} />
            </div>

            <div className="mt-4">
              <LiveBusMarker headingDeg={activeBus.headingDeg} label={activeBus.plateNumber} size={44} />
            </div>

            <div className="mt-4 space-y-2.5 text-xs text-[#374151]">
              <div className="flex items-center gap-2">
                <Bus className="h-4 w-4 text-[#DC2626]" />
                <span><strong>{activeBus.routeName}</strong> ({activeBus.operatorName})</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#6B7280]" />
                <span>Conductor: <strong>{activeBus.conductorName}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#6B7280]" />
                <span>Position: <strong>{activeBus.currentLocation}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-[#6B7280]" />
                <span>Speed: <strong>{activeBus.speedKmh} km/h</strong> · Heading: {activeBus.headingDeg}°</span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#6B7280]" />
                <span>Onboard Load: <strong>{activeBus.activeParcels} parcels</strong> ({activeBus.capacityKg} kg cap)</span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#111827]">All Active Buses ({buses.length})</h3>
          <div className="mt-3 space-y-2">
            {buses.map((bus) => (
              <button
                key={bus.id}
                type="button"
                onClick={() => onSelectBus(bus)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs cursor-pointer ${
                  activeBus?.id === bus.id
                    ? "border-[#DC2626] bg-[#FEF2F2]"
                    : "border-[#E5E7EB] bg-[#F8FAFC] hover:border-red-200"
                }`}
              >
                <div>
                  <div className="font-extrabold text-[#111827]">{bus.plateNumber}</div>
                  <div className="text-[#6B7280]">{bus.routeName}</div>
                </div>
                <span className="font-bold text-[#DC2626]">{bus.activeParcels} boxes</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
