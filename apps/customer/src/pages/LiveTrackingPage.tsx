// Live Bus Tracking page (looks up a parcel by Booking ID through parcelService).
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QrCode, Search } from "lucide-react";
import { LiveBusMarker } from "@busbox/ui";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import {
  getMyParcels,
  getParcelByBookingId,
  subscribeToParcelTracking,
  type CustomerParcel,
} from "../services/parcelService";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows the live bus location and handover OTP for a searched Booking ID.
export function LiveTrackingPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get("id") ?? "";

  const [query, setQuery] = useState(initialId);
  const [parcel, setParcel] = useState<CustomerParcel | null>(null);
  const [loading, setLoading] = useState(true);
  const [searched, setSearched] = useState(Boolean(initialId));

  // Load requested Booking ID from URL or fall back to the signed-in customer's latest parcel.
  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoading(true);
      try {
        if (initialId) {
          const found = await getParcelByBookingId(initialId);
          if (active) setParcel(found);
        } else if (customer) {
          const list = await getMyParcels(customer.id);
          if (active && list[0]) {
            setParcel(list[0]);
            setQuery(list[0].bookingId);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [initialId, customer]);

  // Subscribe to live status & GPS updates whenever a parcel is being tracked.
  useEffect(() => {
    if (!parcel?.bookingId) return;
    return subscribeToParcelTracking(parcel.bookingId, (updated) => {
      setParcel(updated);
    });
  }, [parcel?.bookingId]);

  // Search for a parcel whenever the user submits a Booking ID.
  async function handleTrackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const found = await getParcelByBookingId(query);
      setParcel(found);
    } finally {
      setLoading(false);
    }
  }

  return (
    <CustomerPortalShell
      title="Live Bus Tracking"
      subtitle="Real-time inter-city corridor & receiver OTP verification"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Search bar for Booking ID */}
        <form
          onSubmit={handleTrackSubmit}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4"
        >
          <div className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 focus-within:border-[#DC2626] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Booking ID (e.g. BBX-2026-1234)"
              className="w-full bg-transparent text-sm text-[#111827] outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            Track Parcel
          </button>
          {parcel && (
            <span className="rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#DC2626]">
              Tracking: {parcel.bookingId}
            </span>
          )}
        </form>

        {loading ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
            Fetching live parcel tracking data...
          </div>
        ) : !parcel ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
            <p className="text-base font-bold text-[#111827]">
              {searched ? "No parcel found for that Booking ID" : "Enter a Booking ID to track"}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {searched
                ? "Double-check the Booking Number from your receipt or booking confirmation."
                : "Type your BusBox Booking Number above to monitor live bus movement and handover OTP."}
            </p>
          </div>
        ) : (
          /* Left: live bus map | Right: OTP and bus details */
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            {/* Left card: bus route and map */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">{parcel.route}</h2>
                  <p className="text-xs text-[#6B7280]">
                    {parcel.busPlate} • {parcel.currentLocation}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>Live • {parcel.statusLabel}</span>
                </span>
              </div>

              {/* Map box showing destination, bus icon, and past stops */}
              <div className="relative mt-5 flex h-80 flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-6">
                <div className="flex items-center justify-between text-xs font-bold text-[#6B7280]">
                  <span>{parcel.destinationCity}</span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700">
                    Destination
                  </span>
                </div>

                {/* 3D bus icon turned to match the bus direction */}
                <div className="my-auto flex flex-col items-center gap-3">
                  <LiveBusMarker
                    headingDeg={parcel.headingDeg}
                    label={`${parcel.bookingId} · ${parcel.busPlate}`}
                    size={48}
                  />
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#6B7280] shadow-xs">
                    {parcel.currentBusOrHub}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-[#6B7280]">
                  <span>Origin: {parcel.originCity}</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                    {parcel.collectionType}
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
                  {parcel.otpCode}
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  Share this code or show your Receiver QR Pass at handover.
                </p>
                <Link
                  to={`/receiver-pass?id=${encodeURIComponent(parcel.bookingId)}`}
                  className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Open Receiver QR Pass</span>
                </Link>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Receiver</span>
                  <span className="font-semibold text-[#111827]">{parcel.receiverName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Bus Plate</span>
                  <span className="font-semibold text-[#111827]">{parcel.busPlate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Conductor</span>
                  <span className="font-semibold text-[#111827]">{parcel.conductorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Collection</span>
                  <span className="font-semibold text-[#111827]">{parcel.collectionType}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerPortalShell>
  );
}
