// Shared BusBox logo component displaying the official brand mark and portal title.
import busboxLogo from "../assets/busbox-logo.png";

interface PortalLogoProps {
  /** Optional subtitle shown under BusBox, such as "Admin Portal" or "Hub Portal". */
  subtitle?: string;
}

/**
 * Renders the official BusBox brand logo inside light sidebars and authentication cards.
 */
export function PortalLogo({ subtitle }: PortalLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Official BusBox red emblem */}
      <img
        src={busboxLogo}
        alt="BusBox Logo"
        className="h-9 w-9 rounded-xl object-contain shrink-0"
      />
      <div className="leading-tight">
        <div className="text-lg font-extrabold tracking-tight text-[#111827]">
          BusBox
        </div>
        {subtitle ? (
          <div className="text-xs font-medium text-[#6B7280]">{subtitle}</div>
        ) : null}
      </div>
    </div>
  );
}
