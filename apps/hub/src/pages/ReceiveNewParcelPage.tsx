import { useState } from "react";
import { CheckCircle2, Printer, QrCode, Search } from "lucide-react";

export function ReceiveNewParcelPage() {
  const [bookingInput, setBookingInput] = useState("BB-2026-0501");
  const [showDetails, setShowDetails] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(false);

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
              placeholder="Booking number (e.g. BB-2026-0501)"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
          >
            Search Booking
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-5 py-2.5 text-sm font-bold text-[#DC2626] transition hover:bg-[#FEE2E2]"
          >
            <QrCode className="h-4 w-4" />
            <span>Scan QR</span>
          </button>
        </div>
      </div>

      {/* Booking Details + Print Label (shown after Search Booking) */}
      {showDetails && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#111827]">Booking Details · {bookingInput || "BB-2026-0501"}</h3>
            <span className="rounded-full border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1 text-[11px] font-bold text-[#DC2626]">
              BOOKED · PENDING HUB DROP-OFF
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#059669]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Ready for QR</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">PARCEL INFORMATION</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">Laptop &amp; Accessories Box</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">Category: Electronics · Weight: 2.8 kg</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">ROUTE &amp; DATE</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">CMB-01 → KDY-01</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">Booked: 13 Dec 2026</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">SENDER</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">Kasun Perera</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">077 123 4567</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">RECEIVER</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">Amal Fernando</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">071 987 6543</p>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setQrGenerated(true)}
              className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
            >
              {qrGenerated ? "QR Label Generated" : "Generate QR Label"}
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
              <p className="text-sm font-extrabold text-[#111827]">{bookingInput || "BB-2026-0501"}</p>
              <p className="text-xs font-semibold text-[#374151]">CMB-01 → KDY-01</p>
              <p className="text-xs text-[#6B7280]">Amal Fernando</p>
              <p className="text-xs text-[#6B7280]">Electronics · 2.8 kg</p>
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
    </div>
  );
}
