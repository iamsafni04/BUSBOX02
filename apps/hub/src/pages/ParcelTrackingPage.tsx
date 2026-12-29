import { useEffect, useState } from "react";
import { Check, Minus, Plus, Search } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface TrackingEventRow {
  title: string;
  meta: string;
  status: string;
  dotClass: string;
  badgeClass: string;
}

export function ParcelTrackingPage() {
  const [parcelId, setParcelId] = useState("");
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [events, setEvents] = useState<TrackingEventRow[]>([]);

  useEffect(() => {
    let active = true;
    const id = parcelId.trim();
    if (!id) {
      setParcel(null);
      setEvents([]);
      return;
    }
    hubApi
      .findParcelById(id)
      .then((found) => {
        if (active) setParcel(found);
      })
      .catch(() => {
        if (active) setParcel(null);
      });
    hubApi
      .getParcelEvents(id)
      .then((data) => {
        if (!active) return;
        setEvents(
          data.map((ev: Record<string, unknown>) => ({
            title: String(ev.title ?? "Event"),
            meta: `${new Date(String(ev.created_at)).toLocaleString()} · ${String(ev.hub_code ?? "CMB-01")}`,
            status: String(ev.status ?? "Completed"),
            dotClass: ev.status === "Completed" ? "bg-[#059669]" : "bg-[#DC2626]",
            badgeClass: ev.status === "Completed" ? "bg-[#ECFDF5] text-[#059669]" : "bg-[#FEF3C7] text-[#D97706]",
          }))
        );
      })
      .catch(() => {
        if (active) setEvents([]);
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      {/* Parcel Identifier Field */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">TRACKING PARCEL</p>
          <h2 className="text-lg font-extrabold text-[#111827]">{parcelId.trim() || "—"}</h2>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={parcelId}
            onChange={(e) => setParcelId(e.target.value)}
            placeholder="Enter Parcel ID (e.g. BBX-90418)"
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-2 pl-9 pr-3 text-sm text-[#111827] focus:border-[#DC2626] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Parcel journey */}
      <h2 className="text-base font-bold text-[#111827]">Parcel journey</h2>

      <div className="mt-4 rounded-xl bg-[#F9FAFB] px-6 py-5">
        <div className="relative flex items-start justify-between gap-2">
          {/* Progress Line */}
          <div className="absolute left-[10%] right-[10%] top-4 flex h-1">
            <div className="h-full w-1/2 rounded-l-full bg-[#059669]" />
            <div className="h-full w-1/2 rounded-r-full bg-[#DC2626]" />
          </div>

          {/* Step 1: Origin Hub */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#059669] bg-white text-[#059669]">
              <Check className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
            <p className="text-[11px] font-medium text-[#059669]">Origin · Completed</p>
          </div>

          {/* Bus 1 */}
          <div className="relative z-10 hidden flex-1 flex-col items-center pt-8 text-center sm:flex">
            <p className="text-xs font-bold text-[#111827]">{parcel?.bus ?? "—"}</p>
            <p className="text-[11px] text-[#6B7280]">{parcel?.handoverStatus ?? "Pending"}</p>
          </div>

          {/* Step 2: Current Status */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DC2626] bg-white text-[#DC2626]">
              <Plus className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">Colombo Central Hub</p>
            <p className="text-[11px] font-medium text-[#DC2626]">{parcel?.parcelStatus ?? "Tracking"}</p>
          </div>

          {/* Bus 2 */}
          <div className="relative z-10 hidden flex-1 flex-col items-center pt-8 text-center sm:flex">
            <p className="text-xs font-bold text-[#111827]">{parcel?.bus ?? "—"}</p>
            <p className="text-[11px] text-[#6B7280]">Next Leg</p>
          </div>

          {/* Step 3: Destination Hub */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9CA3AF] bg-white text-[#6B7280]">
              <Minus className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
            <p className="text-[11px] text-[#6B7280]">Destination</p>
          </div>
        </div>
      </div>

      {/* Tracking events */}
      <h3 className="mt-6 text-base font-bold text-[#111827]">Tracking events</h3>
      <div className="mt-3 space-y-3">
        {events.map((ev) => (
          <div
            key={ev.title}
            className="flex items-center justify-between gap-4 rounded-xl bg-[#F9FAFB] px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ev.dotClass}`} />
              <div>
                <p className="text-sm font-bold text-[#111827]">{ev.title}</p>
                <p className="text-xs text-[#6B7280]">{ev.meta}</p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ev.badgeClass}`}>
              {ev.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
