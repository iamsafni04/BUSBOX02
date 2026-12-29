// Public Receiver Collection Pass page: receivers open the shared link and show this QR + OTP to collect their parcel.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bus, CheckCircle2, MapPin, Printer, ShieldCheck } from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import {
  getParcelByBookingId,
  subscribeToParcelTracking,
  type CustomerParcel,
} from "../services/parcelService";
import {
  ParcelQrCode,
  buildReceiverQrValue,
} from "../components/booking/ParcelQrCode";

type Props = {
  onCustomerCareClick?: () => void;
};

// Mobile-friendly public QR pass opened by the receiver via the shared booking link.
export function ReceiverPassPage({ onCustomerCareClick }: Props) {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("id") ?? "";

  const [parcel, setParcel] = useState<CustomerParcel | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch the parcel details live from Supabase by Booking ID.
  useEffect(() => {
    let active = true;
    async function loadParcel() {
      if (!bookingId.trim()) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const found = await getParcelByBookingId(bookingId);
        if (active) setParcel(found);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadParcel();
    return () => {
      active = false;
    };
  }, [bookingId]);

  // Keep the pass status synced live when the parcel is scanned or delivered.
  useEffect(() => {
    if (!parcel?.bookingId) return;
    return subscribeToParcelTracking(parcel.bookingId, (updated) => {
      setParcel(updated);
    });
  }, [parcel?.bookingId]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#111827]">
      <div className="mx-auto max-w-md space-y-5">
        {/* Top brand bar */}
        <div className="flex items-center justify-between">
          <PortalLogo />
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-[11px] font-bold text-[#DC2626]">
            Receiver Collection Pass
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
            Loading your BusBox collection QR pass...
          </div>
        ) : !parcel ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
            <p className="text-base font-bold text-[#111827]">Collection pass not found</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              This link is missing a valid BusBox Booking Number. Ask the sender to resend your
              receiver QR link or track your parcel manually.
            </p>
            <Link
              to="/live-tracking"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#DC2626] px-5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              Go to Live Tracking
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
            {/* Red top pass banner */}
            <div className="bg-[#DC2626] px-6 py-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold tracking-wider uppercase opacity-90">
                    BusBox Handover Pass
                  </p>
                  <h1 className="mt-0.5 text-xl font-extrabold tracking-tight">
                    {parcel.bookingId}
                  </h1>
                </div>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  {parcel.statusLabel}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-red-100">{parcel.route}</p>
            </div>

            {/* Scannable QR Code & OTP */}
            <div className="space-y-5 p-6 text-center">
              <div className="flex flex-col items-center gap-3">
                <ParcelQrCode
                  value={buildReceiverQrValue(parcel.bookingId, parcel.otpCode)}
                  size={210}
                  label={`Receiver collection QR for ${parcel.bookingId}`}
                />
                <p className="text-xs font-medium text-[#6B7280]">
                  Show this QR code to the bus conductor or hub staff to collect your parcel.
                </p>
              </div>

              {/* Delivery OTP pill */}
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3">
                <p className="text-[11px] font-semibold text-[#DC2626]">
                  Backup Receiver OTP
                </p>
                <p className="mt-0.5 text-2xl font-extrabold tracking-wider text-[#B91C1C]">
                  {parcel.otpCode}
                </p>
              </div>

              {/* Parcel handover details */}
              <div className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-left text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280]">Receiver</span>
                  <span className="font-semibold text-[#111827]">{parcel.receiverName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280]">Sender</span>
                  <span className="font-semibold text-[#111827]">{parcel.senderName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280]">Collection Mode</span>
                  <span className="font-semibold text-[#111827]">{parcel.collectionType}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1 text-[#6B7280]">
                    <Bus className="h-3.5 w-3.5" />
                    <span>Assigned Bus</span>
                  </span>
                  <span className="font-semibold text-[#111827]">{parcel.busPlate}</span>
                </div>
              </div>

              {parcel.statusLabel === "Delivered" ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>This parcel has already been delivered.</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#6B7280]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>Verified live via BusBox Network</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <Link
                  to={`/live-tracking?id=${encodeURIComponent(parcel.bookingId)}`}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Track Bus Live</span>
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print / Save Pass</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}
