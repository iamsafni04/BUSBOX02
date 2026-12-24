//  Booking Confirmation & Box Label
import { useState } from "react";
import { Link } from "react-router-dom";
import { Bus, CheckCircle2, MapPin, QrCode } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import boxLabelImg from "../assets/booking/illustration-box-label.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows the confirmed booking label, delivery steps, and Print / Copy buttons.
export function BookingConfirmationPage({ onCustomerCareClick }: Props) {
  // Shows "Copied!" briefly after copying the tracking link.
  const [copied, setCopied] = useState(false);

  // Copy the tracking link to the clipboard.
  function copyTrackingLink() {
    navigator.clipboard?.writeText(`${window.location.origin}/live-tracking?id=BB-2026-8412`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <CustomerPortalShell
      title="Booking Confirmed"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Green success banner */}
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-[#111827]">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>Parcel Booking Created Successfully!</span>
        </div>

        {/* Left: box label and roadmap | Right: bus info and summary */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
          {/* Left card: box label and shipment steps */}
          <div className="space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827]">
                Step 1 — Write This Booking Number on Your Box
              </h2>
              <img src={boxLabelImg} alt="" className="h-9 w-9 object-contain" />
            </div>

            {/* Dashed red  box label showing Booking Number, route, weight, and OTP */}
            <div className="rounded-2xl border-2 border-dashed border-[#DC2626] bg-[#FEF2F2] px-6 py-8 text-center">
              <p className="text-[11px] font-bold tracking-wider text-[#DC2626] uppercase">
                BusBox Booking Number
              </p>
              <p className="mt-2 text-4xl font-extrabold tracking-tight text-[#111827]">
                BB-2026-8412
              </p>
              <p className="mt-2 text-xs font-medium text-[#6B7280]">
                ROUTE: MORATUWA → COLOMBO HUB → BATTICALOA HUB → JAFFNA
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                  Weight: 4.5 kg
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Receiver OTP: #4821
                </span>
              </div>
            </div>

            {/* Shipment roadmap */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#111827]">Shipment roadmap</h3>

              {/* Dotted progress bar across the 3 steps */}
              <div className="relative mx-auto flex max-w-md items-center justify-between py-2">
                <div className="absolute right-6 left-6 h-3 rounded-full bg-[#111827]">
                  <div className="mt-[5px] border-t-2 border-dashed border-white/70" />
                </div>

                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
                  <Bus className="h-4.5 w-4.5" />
                </span>
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
                  <QrCode className="h-4.5 w-4.5" />
                </span>
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
                  <MapPin className="h-4.5 w-4.5" />
                </span>
              </div>

              {/* 3 roadmap cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                  <p className="text-[10px] font-bold text-[#DC2626]">01 / FIRST-MILE PICKUP</p>
                  <p className="mt-1 text-xs font-bold text-[#111827]">Dehiwala Stop handoff</p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                  <p className="text-[10px] font-bold text-[#DC2626]">02 / HUB TRANSFER</p>
                  <p className="mt-1 text-xs font-bold text-[#111827]">Colombo Hub QR label</p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                  <p className="text-[10px] font-bold text-[#DC2626]">03 / LIVE TRACKING</p>
                  <p className="mt-1 text-xs font-bold text-[#111827]">Jaffna handover</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right card: next bus info, booking summary, and buttons */}
          <div className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Next First-Mile Bus (Bus A)</h3>
              <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-[#111827]">WP-NA-8832</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Departs in 14m
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                  Route 100 • Moratuwa → Colombo Central Hub
                </p>
                <p className="mt-2 text-[11px] text-[#6B7280]">
                  Pickup Stop: Dehiwala Junction Bus Stand
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  Conductor: K. Pradeep • +94 71 884 2210
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <h3 className="text-sm font-bold text-[#111827]">Booking Summary</h3>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Sender</span>
                <span className="font-semibold text-[#111827]">Apex Auto Parts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Receiver</span>
                <span className="font-semibold text-[#111827]">S. Piraveen (Jaffna)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Collection Mode</span>
                <span className="font-semibold text-[#111827]">Roadside Bus Stop</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Total Paid</span>
                <span className="font-bold text-[#111827]">LKR 1,450</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                to="/live-tracking"
                className="flex h-11 w-full items-center justify-center rounded-xl bg-[#DC2626] text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Track This Parcel Live
              </Link>

              <button
                type="button"
                onClick={copyTrackingLink}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
              >
                {copied ? "Tracking Link Copied!" : "Copy Tracking Link for Receiver"}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
              >
                Download Booking Slip (PDF)
              </button>
            </div>
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}