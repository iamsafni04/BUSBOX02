// Live Hub Parcel Tracking screen hydrated directly from Supabase public.parcels and public.parcel_events.
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface TimelineRow {
  id: string;
  title: string;
  meta: string;
  status: string;
  dotClass: string;
  badgeClass: string;
}

export function ParcelTrackingPage() {
  const [parcelId, setParcelId] = useState("");
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [events, setEvents] = useState<TimelineRow[]>([]);

  useEffect(() => {
    const id = parcelId.trim();
    if (!id) {
      setParcel(null);
      setEvents([]);
      return;
    }
    let active = true;
    Promise.all([hubApi.findParcelById(id), hubApi.getParcelEvents(id)])
      .then(([foundParcel, eventRows]) => {
        if (!active) return;
        setParcel(foundParcel);
        setEvents(
          (eventRows as Record<string, unknown>[]).map((ev, idx) => ({
            id: String(ev.id ?? idx),
            title: String(ev.title ?? "Status Update"),
            meta: `${new Date(String(ev.created_at)).toLocaleString()} · ${String(ev.hub_code ?? "BusBox")}`,
            status: String(ev.status ?? "BOOKED"),
            dotClass: ev.status === "DELIVERED" ? "bg-[#059669]" : "bg-[#DC2626]",
            badgeClass:
              ev.status === "DELIVERED"
                ? "bg-[#ECFDF5] text-[#059669]"
                : "bg-[#FEF3C7] text-[#D97706]",
          }))
        );
      })
      .catch(() => {
        if (active) {
          setParcel(null);
          setEvents([]);
        }
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">TRACKING PARCEL</p>
          <h2 className="text-lg font-extrabold text-[#111827]">
            {parcel ? `${parcel.bookingNumber} · ${parcel.origin} → ${parcel.destination}` : "Enter a Booking Number"}
          </h2>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={parcelId}
            onChange={(e) => setParcelId(e.target.value)}
            placeholder="Enter Booking ID (e.g. BBX-2026-1987)"
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-2 pl-9 pr-3 text-sm text-[#111827] focus:border-[#DC2626] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <h3 className="text-base font-bold text-[#111827]">Live tracking events</h3>
      <div className="mt-3 space-y-3">
        {events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] px-4 py-6 text-center text-xs text-[#6B7280]">
            {parcelId.trim()
              ? `No tracking events found for "${parcelId.trim()}".`
              : "Type any Customer Booking Number above to load its live Supabase journey."}
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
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
          ))
        )}
      </div>
    </div>
  );
}
