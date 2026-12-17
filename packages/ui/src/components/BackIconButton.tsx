// Unified borderless 24x24 Back arrow button used across all five BusBox portals.
import { ArrowLeft } from "lucide-react";

interface BackIconButtonProps {
  /** Click handler that returns the user to the previous page or step. */
  onClick?: () => void;
  /** Accessible button label for screen readers. */
  ariaLabel?: string;
  className?: string;
}

/**
 * Clean borderless dark left arrow matching the standardized Icon / Back component.
 */
export function BackIconButton({
  onClick,
  ariaLabel = "Go back",
  className = "",
}: BackIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] transition-colors hover:bg-gray-100 cursor-pointer ${className}`}
    >
      <ArrowLeft className="h-5 w-5" strokeWidth={2} />
    </button>
  );
}
