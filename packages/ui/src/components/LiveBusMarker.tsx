// Directional top-down 3D red bus marker used on all BusBox live tracking maps.
import busTopDownImg from "../assets/bus-topdown.png";

/** Supported 8 compass headings for quick directional placement. */
export type BusCompassDirection =
  | "North"
  | "NE"
  | "East"
  | "SE"
  | "South"
  | "SW"
  | "West"
  | "NW";

// Clockwise CSS rotation degrees matching an upward-facing (North = 0 deg) bus sprite.
const DIRECTION_TO_DEGREES: Record<BusCompassDirection, number> = {
  North: 0,
  NE: 45,
  East: 90,
  SE: 135,
  South: 180,
  SW: 225,
  West: 270,
  NW: 315,
};

interface LiveBusMarkerProps {
  /** Named compass direction (North, NE, East, SE, South, SW, West, NW). */
  direction?: BusCompassDirection;
  /** Optional exact GPS bearing in degrees (0 = North, 90 = East, 180 = South, 270 = West). */
  headingDeg?: number;
  /** Bus plate or parcel summary label shown beside the marker. */
  label?: string;
  /** Width and height of the bus sprite in pixels. */
  size?: number;
}

/**
 * Renders the top-down 3D red BusBox bus rotated smoothly along its travel direction.
 */
export function LiveBusMarker({
  direction = "North",
  headingDeg,
  label,
  size = 40,
}: LiveBusMarkerProps) {
  // Exact GPS bearing takes priority over preset compass directions when provided.
  const angle =
    typeof headingDeg === "number"
      ? headingDeg
      : DIRECTION_TO_DEGREES[direction];

  return (
    <div className="inline-flex items-center gap-1.5 select-none">
      <img
        src={busTopDownImg}
        alt={label ? `Live bus ${label}` : "Live BusBox bus"}
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          transform: `rotate(${angle}deg)`,
        }}
        className="object-contain drop-shadow-md transition-transform duration-300"
      />
      {label ? (
        <span className="rounded-full border border-[#DC2626] bg-white px-2.5 py-1 text-xs font-bold text-[#111827] shadow-sm whitespace-nowrap">
          {label}
        </span>
      ) : null}
    </div>
  );
}
