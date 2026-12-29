// Booking Confirmation & Box Label page (loads the real created booking from the parcel service).
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bus, CheckCircle2, Copy, ExternalLink, MapPin, QrCode, Share2 } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import {
  ParcelQrCode,
  buildReceiverPassUrl,
  buildReceiverQrValue,
} from "../components/booking/ParcelQrCode";
import { useAuth } from "../context/AuthContext";
import {
  getMyParcels,
  getParcelByBookingId,
  type CustomerParcel,
} from "../services/parcelService";
import boxLabelImg from "../assets/booking/illustration-box-label.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows the confirmed booking label, delivery steps, and Print / Copy buttons.
export function BookingConfirmationPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get("id");

  const [parcel, setParcel] = useState<CustomerParcel | null>(null);
  const [loading, setLoading] = useState(true);
  // Shows "Copied!" briefly after copying the receiver QR pass link.
  const [copiedQr, setCopiedQr] = useState(false);
  // Shows "Copied!" briefly after copying the live tracking link.
  const [copied, setCopied] = useState(false);

  // Fetch the requested booking (or the customer's most recent booking).
  useEffect(() => {
    let active = true;
    async function loadBooking() {
      setLoading(true);
      try {
        if (requestedId) {
          const found = await getParcelByBookingId(requestedId);
          if (active) setParcel(found);
        } else if (customer) {
          const list = await getMyParcels(customer.id);
          if (active) setParcel(list[0] ?? null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBooking();
    return () => {
      active = false;
    };
  }, [requestedId, customer]);

  // Copy the receiver's QR collection pass link so they can show the QR at handover.
  function copyReceiverQrLink() {
    if (!parcel) return;
    navigator.clipboard?.writeText(buildReceiverPassUrl(parcel.bookingId));
    setCopiedQr(true);
    setTimeout(() => setCopiedQr(false), 2500);
  }

  // Open WhatsApp with a ready-to-send message containing the receiver's QR link and OTP.
  function shareReceiverQrOnWhatsApp() {
    if (!parcel) return;
    const passUrl = buildReceiverPassUrl(parcel.bookingId);
    const text = `Hi ${parcel.receiverName}, your BusBox parcel (${parcel.bookingId}) is booked! Open this link to show your Collection QR & OTP (${parcel.otpCode}) when collecting your parcel: ${passUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  // Copy the tracking link to the clipboard.
  function copyTrackingLink() {
    if (!parcel) return;
    navigator.clipboard?.writeText(
      `${window.location.origin}/live-tracking?id=${encodeURIComponent(parcel.bookingId)}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <CustomerPortalShell
      title="Booking Confirmed"
      onCustomerCareClick={onCustomerCareClick}
    >
      {loading ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
          Loading booking confirmation...
        </div>
      ) : !parcel ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-base font-bold text-[#111827]">No booking found</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Create a parcel booking first to generate your Booking Number and box label.
          </p>
          <Link
            to="/new-booking"
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#DC2626] px-5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            Create New Booking
          </Link>
        </div>
      ) : (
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

              {/* Dashed red box label showing Booking Number, scannable Receiver QR, route, weight, and OTP */}
              <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border-2 border-dashed border-[#DC2626] bg-[#FEF2F2] px-6 py-7 md:flex-row">
                <div className="flex-1 text-center md:text-left">
                  <p className="text-[11px] font-bold tracking-wider text-[#DC2626] uppercase">
                    BusBox Booking Number
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
                    {parcel.bookingId}
                  </p>
                  <p className="mt-2 text-xs font-medium text-[#6B7280] uppercase">
                    ROUTE: {parcel.route}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 md:justify-start">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                      Weight: {parcel.weightKg} kg
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#374151]">
                      Size: {parcel.dimensionsCm}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#374151]">
                      {parcel.category}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      Receiver OTP: {parcel.otpCode}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-[#6B7280]">
                    Send the Receiver QR Pass link to <strong>{parcel.receiverName}</strong> so
                    they can show this QR code to the conductor or hub staff to collect the parcel.
                  </p>
                </div>

                {/* Scannable Receiver Collection QR Code */}
                <div className="flex shrink-0 flex-col items-center gap-2 rounded-2xl border border-[#FECACA] bg-white p-3.5 shadow-xs">
                  <ParcelQrCode
                    value={buildReceiverQrValue(parcel.bookingId, parcel.otpCode)}
                    size={148}
                    label={`Receiver handover QR code for ${parcel.bookingId}`}
                  />
                  <span className="text-[11px] font-bold text-[#DC2626]">
                    Receiver Collection QR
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
                    <p className="mt-1 text-xs font-bold text-[#111827]">
                      {parcel.originCity} handoff
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                    <p className="text-[10px] font-bold text-[#DC2626]">02 / HUB TRANSFER</p>
                    <p className="mt-1 text-xs font-bold text-[#111827]">
                      Hub QR label &amp; dispatch
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                    <p className="text-[10px] font-bold text-[#DC2626]">03 / LIVE TRACKING</p>
                    <p className="mt-1 text-xs font-bold text-[#111827]">
                      {parcel.destinationCity} handover
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right card: next bus info, booking summary, and buttons */}
            <div className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-6">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Dispatch Status</h3>
                <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#111827]">
                      {parcel.busPlate}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      {parcel.statusLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">{parcel.route}</p>
                  <p className="mt-2 text-[11px] text-[#6B7280]">
                    Current stage: {parcel.currentBusOrHub}
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Conductor: {parcel.conductorName}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <h3 className="text-sm font-bold text-[#111827]">Booking Summary</h3>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Sender</span>
                  <span className="font-semibold text-[#111827]">{parcel.senderName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Receiver</span>
                  <span className="font-semibold text-[#111827]">{parcel.receiverName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Collection Mode</span>
                  <span className="font-semibold text-[#111827]">{parcel.collectionType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Weight</span>
                  <span className="font-semibold text-[#111827]">{parcel.weightKg} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Dimensions (L×W×H)</span>
                  <span className="font-semibold text-[#111827]">{parcel.dimensionsCm}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Category</span>
                  <span className="font-semibold text-[#111827]">{parcel.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Total Paid</span>
                  <span className="font-bold text-[#111827]">
                    LKR {parcel.feeLkr.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={copyReceiverQrLink}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#DC2626] text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <Copy className="h-4 w-4" />
                  <span>
                    {copiedQr ? "Receiver QR Link Copied!" : "Copy Receiver QR Link"}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={shareReceiverQrOnWhatsApp}
                    className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>WhatsApp QR</span>
                  </button>

                  <Link
                    to={`/receiver-pass?id=${encodeURIComponent(parcel.bookingId)}`}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View QR Pass</span>
                  </Link>
                </div>

                <Link
                  to={`/live-tracking?id=${encodeURIComponent(parcel.bookingId)}`}
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                >
                  Track This Parcel Live
                </Link>

                <button
                  type="button"
                  onClick={copyTrackingLink}
                  className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#4B5563] hover:bg-[#F9FAFB]"
                >
                  {copied ? "Tracking Link Copied!" : "Copy Live Tracking Link"}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#4B5563] hover:bg-[#F9FAFB]"
                >
                  Download Booking Slip (PDF)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </CustomerPortalShell>
  );
}
