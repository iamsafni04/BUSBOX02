import { ArrowLeft, Bus, CheckCircle2, MapPin } from "lucide-react";

interface AssignedParcelRoutePageProps {
  parcelId?: string;
  onBack?: () => void;
}

const ROUTE_STOPS = [
  { hub: "Colombo Central Hub (CMB-01)", time: "16 Dec 2026, 08:15", status: "Departed", done: true },
  { hub: "Kegalle Transit Stop", time: "16 Dec 2026, 10:05", status: "Passed", done: true },
  { hub: "Kandy Central Hub (KDY-01)", time: "ETA 11:30", status: "Destination", done: false },
];

export function AssignedParcelRoutePage({ parcelId = "BBX-90418", onBack }: AssignedParcelRoutePageProps) {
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
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-[#DC2626]" />
            <div>
              <h2 className="text-lg font-bold text-[#111827]">Assigned Parcel Route · {parcelId}</h2>
              <p className="text-xs text-[#6B7280]">CMB-01 → KDY-01 · Bus CP-3310</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
            <Bus className="h-3.5 w-3.5" />
            <span>In Transit</span>
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {ROUTE_STOPS.map((stop) => (
            <div key={stop.hub} className="flex items-start justify-between gap-4 rounded-xl bg-[#F9FAFB] p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className={`mt-0.5 h-5 w-5 shrink-0 ${stop.done ? "text-[#059669]" : "text-[#D1D5DB]"}`} />
                <div>
                  <p className="text-sm font-bold text-[#111827]">{stop.hub}</p>
                  <p className="text-xs text-[#6B7280]">{stop.time}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#4B5563]">{stop.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
