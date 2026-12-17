// Floating bottom-right Customer Care action pill shared across every BusBox screen.
import { Headphones } from "lucide-react";

interface CustomerCareButtonProps {
  /** Optional handler to open the support dialog or hotline info. */
  onClick?: () => void;
}

/**
 * Displays the persistent bottom-right Customer Care pill with online status dot.
 */
export function CustomerCareButton({ onClick }: CustomerCareButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed right-6 bottom-6 z-40 inline-flex items-center gap-2.5 rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] shadow-lg transition-all hover:border-[#DC2626] hover:shadow-xl cursor-pointer"
    >
      {/* Red circular headset badge */}
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#DC2626] text-white">
        <Headphones className="h-4 w-4" />
      </span>
      <span>Customer Care</span>
      {/* Green live-availability indicator dot */}
      <span
        className="h-2 w-2 rounded-full bg-emerald-500"
        aria-hidden="true"
      />
    </button>
  );
}
