// Shared two-column authentication layout used across all BusBox Customer Sign-In and Forgot Password screens.
import type { ReactNode } from "react";
import { CustomerCareButton } from "@busbox/ui";
import busboxLogoBadge from "../../assets/auth/busbox-logo-badge.png";
import iconBox from "../../assets/auth/icon-box.svg";
import iconBus from "../../assets/auth/icon-bus.svg";
import iconShield from "../../assets/auth/icon-shield.svg";

/** Props accepted by AuthLayout so each auth screen can customize the card and optional headline. */
interface AuthLayoutProps {
    /** Headline shown on the left red brand panel (Corporate Login uses a B2B-specific headline). */
    heroTitle?: string;
    /** The form content rendered inside the centered white card on the right. */
    children: ReactNode;
    /** Optional click handler for the floating bottom-right Customer Care pill. */
    onCustomerCareClick?: () => void;
}

// Three value propositions shown below the hero copy on every Customer auth screen.
const BRAND_HIGHLIGHTS = [
    { icon: iconBox, text: "Instant Booking Numbers for Parcel Boxes" },
    { icon: iconBus, text: "Live Inter-City Bus & Transfer Tracking" },
    { icon: iconShield, text: "OTP-Verified Roadside or Hub Collection" },
];

/**
 * Renders the Figma split-screen auth layout: red BusBox brand panel on the left,
 * centered white form card on the right, and the shared Customer Care button at bottom-right.
 */
export function AuthLayout({
    heroTitle = "Sri Lanka's Inter-Route B2B Parcel Network",
    children,
    onCustomerCareClick,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen w-full bg-[#F9FAFB]">
            {/* Left Red Brand Panel (568px wide on desktop, hidden on small mobile screens) */}
            <aside className="hidden w-[568px] shrink-0 flex-col justify-between bg-[#DC2626] px-14 pt-[52px] pb-11 text-white lg:flex">
                {/* Top brand badge + BusBox wordmark */}
                <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[12px] border-[1.5px] border-[#FFABB5]">
                        <img
                            src={busboxLogoBadge}
                            alt="BusBox emblem"
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <span className="text-[24px] font-extrabold tracking-tight text-white">
                        BusBox
                    </span>
                </div>

                {/* Center hero headline, description, and 3 highlight rows */}
                <div className="my-auto flex flex-col gap-5 py-8">
                    <h1 className="max-w-[456px] text-[37px] leading-[46px] font-extrabold tracking-[-0.9px] text-white">
                        {heroTitle}
                    </h1>
                    <p className="max-w-[456px] text-[15px] leading-[24px] font-normal text-white/90">
                        Book inter-city bus parcels in seconds, get instant Booking Numbers,
                        and track live bus locations from pickup to handover.
                    </p>

                    <ul className="flex flex-col gap-3 pt-2">
                        {BRAND_HIGHLIGHTS.map((item) => (
                            <li key={item.text} className="flex items-center gap-3 py-1">
                                <img
                                    src={item.icon}
                                    alt=""
                                    aria-hidden="true"
                                    className="h-[18px] w-[18px] shrink-0"
                                />
                                <span className="text-[14px] font-medium text-white">
                                    {item.text}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Bottom copyright caption */}
                <p className="text-center text-[12px] font-normal text-white/75">
                    © 2026 BusBox Sri Lanka
                </p>
            </aside>

            {/* Right Light Canvas + Centered White Form Card */}
            <main className="flex flex-1 items-center justify-center bg-[#F9FAFB] p-6 sm:p-10">
                <div className="w-full max-w-[488px] rounded-[16px] border border-[#E5E7EB] bg-white p-10 shadow-[0_12px_32px_0_rgba(15,23,38,0.06)]">
                    {children}
                </div>
            </main>

            {/* Shared bottom-right Customer Care button from @busbox/ui */}
            <CustomerCareButton onClick={onCustomerCareClick} />
        </div>
    );
}