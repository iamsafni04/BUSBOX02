// Live Bus Tracking page.
import { useState } from "react";
import { Search } from "lucide-react";
import { LiveBusMarker } from "@busbox/ui";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { CUSTOMER_SHIPMENTS, DEMO_LIVE_BUSES } from "../services/customerData";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows the live bus location and handover OTP for a searched Booking ID.
export function LiveTrackingPage({ onCustomerCareClick }: Props) {
  const [query, setQuery] = useState("BB-2026-8412");

  // Find the parcel that matches the typed Booking ID (or show the first parcel if not found).
  const activeParcel =
    CUSTOMER_SHIPMENTS.find(
      (p) => p.bookingId.toLowerCase() === query.trim().toLowerCase()
    ) || CUSTOMER_SHIPMENTS[0];

  // Pick the demo bus currently carrying this parcel.
  const activeBus = DEMO_LIVE_BUSES[2];

  return (
    <CustomerPortalShell
      title="Live Bus Tracking"
      subtitle="Real-time inter-city corridor & receiver OTP verification"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Search bar for Booking ID */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 focus-within:border-[#DC2626] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Booking ID (e.g. BB-2026-8412)"
              className="w-full bg-transparent text-sm text-[#111827] outline-none"
            />
          </div>
          <span className="rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#DC2626]">
            Tracking: {activeParcel.bookingId}
          </span>
        </div>

        {/* Left: live bus map | Right: OTP and bus details */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          {/* Left card: bus route and map */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {activeParcel.route}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {activeBus.plateNumber} • {activeBus.currentLocation}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                GPS Live • ETA 18 min
              </span>
            </div>

            {/* Map box showing destination, bus icon, and past stops */}
            <div className="relative mt-5 flex h-80 flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-6">
              <div className="flex items-center justify-between text-xs font-bold text-[#6B7280]">
                <span>Jaffna North Hub</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700">
                  Destination
                </span>
              </div>

              {/* 3D bus icon turned to match the bus direction */}
              <div className="my-auto flex flex-col items-center gap-3">
                <LiveBusMarker
                  headingDeg={activeBus.headingDeg}
                  label={`${activeParcel.bookingId} · ${activeBus.plateNumber}`}
                  size={48}
                />
                <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#6B7280] shadow-xs">
                  {activeBus.currentLocation} ({activeBus.routeName})
                </span>
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-[#6B7280]">
                <span>Moratuwa → Colombo → Batticaloa</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                  Completed Hops
                </span>
              </div>
            </div>
          </div>

          {/* Right card: OTP code and bus details */}
          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Handover &amp; OTP</h3>

            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-center">
              <p className="text-xs font-semibold text-[#DC2626]">
                Receiver Delivery OTP
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#B91C1C]">
                {activeParcel.otpCode}
              </p>
              <p className="mt-1 text-[11px] text-[#6B7280]">
                Share this code with the bus conductor at handover.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Receiver</span>
                <span className="font-semibold text-[#111827]">{activeParcel.receiver}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Bus Plate</span>
                <span className="font-semibold text-[#111827]">{activeBus.plateNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Conductor</span>
                <span className="font-semibold text-[#111827]">{activeBus.conductorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Collection</span>
                <span className="font-semibold text-[#111827]">{activeParcel.collectionType}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}