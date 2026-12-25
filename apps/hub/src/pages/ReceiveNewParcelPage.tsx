// Hub intake screen looking up real Customer Portal bookings in Supabase and printing QR labels.
import { useState } from "react";
import { CheckCircle2, Printer, QrCode, Search, X } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

export function ReceiveNewParcelPage() {
  const [bookingInput, setBookingInput] = useState("");
  const [bookingParcel, setBookingParcel] = useState<ParcelRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(false);

  const handleLookup = async (bookingNo: string) => {
    const clean = bookingNo.trim();
    if (!clean) {
      setLookupError("Enter a real Booking Number (e.g. BBX-2026-1987).");
      setBookingParcel(null);
      return;
    }
    setLookupError(null);
    const found = await hubApi.lookupBooking(clean);
    if (!found) {
      setBookingParcel(null);
      setLookupError(`Booking "${clean}" was not found in Supabase.`);
      return;
    }
    setBookingParcel(found);
    setQrGenerated(found.parcelStatus === "AT_ORIGIN_HUB");
  };

  return (
    <div className="space-y-6">
      {/* Booking Lookup */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-lg font-bold text-[#111827]">Booking Lookup</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={bookingInput}
              onChange={(e) => setBookingInput(e.target.value)}
              placeholder="Enter Booking Number (e.g. BBX-2026-1987)"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleLookup(bookingInput)}
            className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
          >
            Search Booking
          </button>
          <button
            type="button"
            onClick={() => setShowScanner(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-5 py-2.5 text-sm font-bold text-[#DC2626] transition hover:bg-[#FEE2E2]"
          >
            <QrCode className="h-4 w-4" />
            <span>Scan QR</span>
          </button>
        </div>
        {lookupError && (
          <p className="mt-3 rounded-xl bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#DC2626]">
            {lookupError}
          </p>
        )}
      </div>

      {/* Live Booking Details + Print Label */}
      {bookingParcel && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#111827]">Booking Details · {bookingParcel.bookingNumber}</h3>
              <span className="rounded-full border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1 text-[11px] font-bold text-[#DC2626]">
                {bookingParcel.parcelStatus}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#059669]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{qrGenerated ? "Accepted at Origin Hub & QR Label Ready" : "Verified booking ready for Hub intake"}</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F9FAFB] p-4">
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">HANDOVER MODE</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.handoverStatus}</p>
                <p className="mt-0.5 text-xs text-[#6B7280]">Assigned Bus: {bookingParcel.bus}</p>
              </div>
              <div className="rounded-xl bg-[#F9FAFB] p-4">
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">ROUTE &amp; DATE</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {bookingParcel.origin} → {bookingParcel.destination}
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">Booked: {bookingParcel.timestamp}</p>
              </div>
              <div className="rounded-xl bg-[#F9FAFB] p-4">
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">SENDER</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.sender}</p>
              </div>
              <div className="rounded-xl bg-[#F9FAFB] p-4">
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">RECEIVER</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.receiver}</p>
              </div>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={async () => {
                  await hubApi.acceptParcel(bookingParcel.id);
                  setBookingParcel({ ...bookingParcel, parcelStatus: "AT_ORIGIN_HUB", handoverStatus: "Drop-off Verified" });
                  setQrGenerated(true);
                }}
                className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
              >
                {qrGenerated ? "Accepted & QR Label Issued" : "Accept Parcel & Generate QR Label"}
              </button>
            </div>
          </div>

          {/* Print Label */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-lg font-bold text-[#111827]">Print Label</h3>
            <div className="mt-4 flex items-center gap-4 rounded-xl border border-[#E5E7EB] p-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-[#111827] text-white">
                <QrCode className="h-14 w-14" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-[#6B7280]">BUSBOX PARCEL LABEL</p>
                <p className="text-sm font-extrabold text-[#111827]">{bookingParcel.bookingNumber}</p>
                <p className="text-xs font-semibold text-[#374151]">
                  {bookingParcel.origin} → {bookingParcel.destination}
                </p>
                <p className="text-xs text-[#6B7280]">{bookingParcel.receiver}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
            >
              <Printer className="h-4 w-4" />
              <span>Print Label</span>
            </button>
          </div>
        </div>
      )}

      {/* QR Scanner Modal */}
      {showScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#DC2626]" />
                <h3 className="text-base font-bold text-[#111827]">Scan Booking QR</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DC2626]/40 bg-[#111827] py-10 text-white">
              <QrCode className="h-14 w-14 text-white/80" />
              <p className="mt-3 text-xs font-medium text-white/75">Paste or scan a live BusBox booking number below</p>
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={bookingInput}
                onChange={(e) => setBookingInput(e.target.value)}
                placeholder="BBX-2026-..."
                className="flex-1 rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm text-[#111827]"
              />
              <button
                type="button"
                onClick={() => {
                  setShowScanner(false);
                  void handleLookup(bookingInput);
                }}
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-bold text-white hover:bg-[#B91C1C]"
              >
                Lookup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
