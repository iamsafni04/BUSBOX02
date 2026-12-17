// Shared primary, secondary, and ghost button variants for the BusBox Red & White theme.
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent shadow-xs",
  secondary:
    "bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100 border border-red-200",
  outline:
    "bg-white text-[#111827] hover:bg-gray-50 border border-[#E5E7EB]",
  ghost:
    "bg-transparent text-[#374151] hover:bg-gray-100 border border-transparent",
};

/**
 * Standard BusBox action button supporting primary red, soft red secondary, and neutral styles.
 */
export function Button({
  variant = "primary",
  icon,
  children,
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_STYLES[variant]} ${className}`}
    >
      {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
      {children}
    </button>
  );
}
