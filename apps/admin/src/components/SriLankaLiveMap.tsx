// Interactive Sri Lanka corridor live tracking map displaying hubs, accident alerts, and directional 3D buses.
import { AlertTriangle, Navigation, Play, Pause } from "lucide-react";
import { LiveBusMarker } from "@busbox/ui";
import type { AdminBus } from "../services/adminData";

interface SriLankaLiveMapProps {
  /** Active buses plotted on the Sri Lanka corridor canvas. */
  buses: AdminBus[];
  /** Currently selected bus plate for highlighting and inspection. */
  selectedPlate?: string | null;
  /** Callback fired when an administrator clicks a bus marker. */
  onSelectBus?: (bus: AdminBus) => void;
  /** Whether live simulated movement is active for demo presentations. */
  isSimulating?: boolean;
  /** Toggles smooth bus movement along the routes. */
  onToggleSimulation?: () => void;
  /** Taller canvas option used on the dedicated Full Live Map screen. */
  tall?: boolean;
}

// Fixed Sri Lanka regional hub pins aligned with the vector corridor paths below.
const HUB_PINS = [
  { name: "Jaffna Hub", x: 52, y: 11 },
  { name: "Batticaloa Hub", x: 74, y: 45 },
  { name: "Kandy Hub", x: 52, y: 61 },
  { name: "Colombo Hub", x: 24, y: 68 },
  { name: "Galle Hub", x: 46, y: 90 },
];

/**
 * Renders the visual Sri Lanka corridor map with directional 3D Red Bus markers and accident callout.
 */
export function SriLankaLiveMap({
  buses,
  selectedPlate,
  onSelectBus,
  isSimulating = false,
  onToggleSimulation,
  tall = false,
}: SriLankaLiveMapProps) {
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
              Live Sri Lanka Corridor Map
            </h2>
            <p className="text-xs text-[#6B7280]">
              Real-time directional bus movement · click any bus for telemetry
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

      {/* Sri Lanka Map Canvas */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] ${
          tall ? "h-[580px]" : "h-[460px]"
        }`}
      >
        {/* Subtle dashed coordinate grid */}
        <svg
          viewBox="0 0 700 560"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern id="busbox-grid" width="70" height="70" patternUnits="userSpaceOnUse">
              <path
                d="M 70 0 L 0 0 0 70"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            </pattern>
          </defs>
          <rect width="700" height="560" fill="url(#busbox-grid)" />

          {/* Clean Sri Lanka island silhouette */}
          <path
            d="M 335 38 C 368 42, 398 92, 435 162 C 468 228, 502 288, 506 365 C 510 442, 466 515, 372 528 C 282 540, 218 490, 206 410 C 194 330, 224 222, 260 132 C 285 72, 305 35, 335 38 Z"
            fill="#FFFFFF"
            stroke="#D1D5DB"
            strokeWidth="2.5"
          />

          {/* Main Inter-City Bus Corridors: Moratuwa -> Colombo -> Kandy -> Batticaloa -> Jaffna */}
          <path
            d="M 244 426 L 236 382 L 348 312 L 478 260 L 420 154 L 342 66"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Southern Corridor: Moratuwa -> Galle */}
          <path
            d="M 244 426 Q 262 472 292 508"
            fill="none"
            stroke="#DC2626"
            strokeWidth="3"
            strokeDasharray="7 6"
            strokeLinecap="round"
          />
        </svg>

        {/* Regional Hub Labels */}
        {HUB_PINS.map((hub) => (
          <div
            key={hub.name}
            style={{ left: `${hub.x}%`, top: `${hub.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] shadow-xs"
          >
            <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
            <span>{hub.name}</span>
          </div>
        ))}

        {/* Live Road Accident Alert Badge */}
        <div
          style={{ left: "60%", top: "39%" }}
          className="absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 shadow-sm"
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          <span>Accident · Dambulla</span>
        </div>

        {/* Directional 3D Red Bus Markers */}
        {buses.map((bus) => {
          const isSelected = selectedPlate === bus.plateNumber;
          return (
            <button
              key={bus.id}
              type="button"
              onClick={() => onSelectBus?.(bus)}
              style={{ left: `${bus.mapX}%`, top: `${bus.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1 transition-all duration-700 cursor-pointer ${
                isSelected ? "z-20 ring-2 ring-[#DC2626] ring-offset-2 bg-red-50/60" : "z-10 hover:scale-105"
              }`}
              title={`${bus.plateNumber} — ${bus.routeName} (${bus.currentLocation})`}
            >
              <LiveBusMarker
                headingDeg={bus.headingDeg}
                label={`${bus.plateNumber} • ${bus.activeParcels}`}
                size={36}
              />
            </button>
          );
        })}
      </div>

      {/* Compact Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-[#6B7280]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
          Active Corridor & Hubs
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          Road Accident / Delay Alert
        </span>
        <span>3D Bus rotates automatically with travel heading</span>
      </div>
    </div>
  );
}
