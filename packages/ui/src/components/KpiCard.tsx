// Shared KPI summary card component used on dashboards across all five portals.
import type { ReactNode } from "react";

interface KpiCardProps {
  /** Short metric label displayed above the number. */
  label: string;
  /** Primary numeric or currency value. */
  value: string | number;
  /** Optional short trend or helper caption below the value. */
  helper?: string;
  /** Borderless icon rendered in the top-right corner of the card. */
  icon?: ReactNode;
}

/**
 * Displays a single dashboard KPI metric in a clean white card with subtle border.
 */
export function KpiCard({ label, value, helper, icon }: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
          {label}
        </span>
        {icon ? (
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-3 text-2xl font-extrabold text-[#111827]">{value}</div>
      {helper ? (
        <div className="mt-1 text-xs font-medium text-[#6B7280]">{helper}</div>
      ) : null}
    </div>
  );
}
