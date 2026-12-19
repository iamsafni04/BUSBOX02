import { ArrowLeft, Bus, CheckCircle2, QrCode, User } from "lucide-react";

interface ConductorHandoverPageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function ConductorHandoverPage({ parcelId = "BBX-90399", onBack }: ConductorHandoverPageProps) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Handed Over to Conductor</span>
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Conductor Handover — Received · {parcelId}</h2>
            <p className="text-xs text-[#6B7280]">Colombo → Jaffna · Bus WP-7731</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Received by Conductor</span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Bus className="h-3.5 w-3.5" />
              <span>ASSIGNED BUS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">WP-7731</p>
            <p className="text-xs text-[#6B7280]">Destination: Jaffna Hub</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>CONDUCTOR</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">K. Silva</p>
            <p className="text-xs text-[#6B7280]">Assigned: 15 Dec 2026, 14:01</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <QrCode className="h-3.5 w-3.5" />
              <span>QR CONFIRMATION</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#059669]">Confirmed via Conductor QR</p>
            <p className="text-xs text-[#6B7280]">15 Dec 2026, 14:15</p>
          </div>
        </div>
      </div>
    </div>
  );
}
