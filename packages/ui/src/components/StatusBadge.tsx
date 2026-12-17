// Shared status pill component for parcel stages, bus readiness, and payout states.
type BadgeTone = "red" | "green" | "amber" | "blue" | "gray";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  red: "bg-[#FEF2F2] text-[#DC2626] border-red-200",
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  gray: "bg-gray-100 text-gray-700 border-gray-200",
};

/**
 * Renders a compact pill badge for parcel, trip, or complaint status indicators.
 */
export function StatusBadge({ label, tone = "gray" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
