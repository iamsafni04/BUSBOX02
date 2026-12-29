import { useEffect, useState } from "react";
import { ArrowLeft, Bus, CheckCircle2, QrCode, User } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ConductorHandoverPageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function ConductorHandoverPage({ parcelId = "", onBack }: ConductorHandoverPageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);

  useEffect(() => {
    let active = true;
    if (!parcelId) return;
    hubApi
      .findParcelById(parcelId)
      .then((data) => {
        if (active) setParcel(data);
      })
      .catch(() => {
        if (active) setParcel(null);
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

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
            <h2 className="text-lg font-bold text-[#111827]">
              Conductor Handover — {parcel?.handoverStatus ?? "Pending"} · {parcel?.id ?? (parcelId || "—")}
            </h2>
            <p className="text-xs text-[#6B7280]">
              {parcel ? `${parcel.origin} → ${parcel.destination} · Bus ${parcel.bus}` : "—"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{parcel?.handoverStatus ?? "Received by Conductor"}</span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Bus className="h-3.5 w-3.5" />
              <span>ASSIGNED BUS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.bus ?? "—"}</p>
            <p className="text-xs text-[#6B7280]">Destination: {parcel?.destination ?? "—"}</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>SENDER / RECEIVER</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.sender ?? "—"}</p>
            <p className="text-xs text-[#6B7280]">To: {parcel?.receiver ?? "—"}</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <QrCode className="h-3.5 w-3.5" />
              <span>QR CONFIRMATION</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#059669]">{parcel?.handoverStatus ?? "—"}</p>
            <p className="text-xs text-[#6B7280]">{parcel?.timestamp ?? "—"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
