import { ArrowLeft, Bus, MapPin, Package, User } from "lucide-react";

interface ParcelDetailsPageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function ParcelDetailsPage({ parcelId = "BBX-90421", onBack }: ParcelDetailsPageProps) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Parcel Details · {parcelId}</h2>
            <p className="text-xs text-[#6B7280]">CMB-01 → KDY-01 · Assigned to CP-3310</p>
          </div>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">Ready</span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Package className="h-3.5 w-3.5" />
              <span>PARCEL INFO</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">Laptop &amp; Accessories Box</p>
            <p className="text-xs text-[#6B7280]">Electronics · 2.8 kg</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>SENDER &amp; RECEIVER</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">Kasun Perera → Amal Fernando</p>
            <p className="text-xs text-[#6B7280]">077 123 4567 · 071 987 6543</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Bus className="h-3.5 w-3.5" />
              <span>BUS &amp; ROUTE</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">CP-3310 (Colombo → Kandy)</p>
            <p className="text-xs text-[#6B7280]">Conductor: A. Perera</p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#DC2626]">
          <MapPin className="h-4 w-4 shrink-0" />
          <span>Parcel journey &amp; handover history preserved. Conductor QR scan updates status automatically.</span>
        </div>
      </div>
    </div>
  );
}
