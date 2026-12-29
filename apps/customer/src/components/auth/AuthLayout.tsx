// Shared split-screen authentication layout 
import type { ReactNode } from "react";
import { CustomerCareButton } from "@busbox/ui";
import logoBadge from "../../assets/auth/busbox-logo-badge.png";
import boxIcon from "../../assets/auth/icon-box.svg";
import busIcon from "../../assets/auth/icon-bus.svg";
import shieldIcon from "../../assets/auth/icon-shield.svg";

type Props = {
  heroTitle?: string;
  children: ReactNode;
  onCustomerCareClick?: () => void;
};

// Three key platform highlights  in left red panel.
const highlights = [
  { icon: boxIcon, label: "Instant Booking Numbers for Parcel Boxes" },
  { icon: busIcon, label: "Live Inter-City Bus & Transfer Tracking" },
  { icon: shieldIcon, label: "OTP-Verified Roadside or Hub Collection" },
];

// red BusBox brand panel, right form card, Customer Care button.
export function AuthLayout({
  heroTitle = "Sri Lanka's Inter-Route B2B Parcel Network",
  children,
  onCustomerCareClick,
}: Props) {
  return (
    <div className="flex min-h-screen w-full bg-[#F9FAFB]">
      {/* Left red BusBox brand panel */}
      <aside className="hidden w-[568px] shrink-0 flex-col justify-between bg-[#DC2626] px-14 py-12 text-white lg:flex">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 overflow-hidden rounded-xl border border-[#FFABB5]">
            <img src={logoBadge} alt="BusBox" className="h-full w-full object-cover" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">BusBox</span>
        </div>

        <div className="my-auto space-y-5 py-8">
          <h1 className="max-w-md text-4xl leading-tight font-extrabold tracking-tight">
            {heroTitle}
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-white/90">
            Book inter-city bus parcels in seconds, get instant Booking Numbers,
            and track live bus locations from pickup to handover.
          </p>

          <ul className="space-y-3 pt-2">
            {highlights.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-sm font-medium">
                <img src={item.icon} alt="" className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-center text-xs text-white/75">© 2026 BusBox Sri Lanka</p>
      </aside>

      {/* Right white form card */}
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[488px] rounded-2xl border border-[#E5E7EB] bg-white p-10 shadow-sm">
          {children}
        </div>
      </main>

      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}