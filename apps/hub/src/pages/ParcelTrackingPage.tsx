// Looks up a parcel and displays its tracking event timeline.
import { useEffect, useState } from "react";
import { Flag, MapPin, Search } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface TrackingEventRow {
  title: string;
  meta: string;
  status: string;
  dotClass: string;
  badgeClass: string;
}

// Finds a parcel by ID and shows its saved tracking events.
export function ParcelTrackingPage() {
  // Keep the search text, parcel, timeline, and request status for the page.
  const [parcelId, setParcelId] = useState("");
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [events, setEvents] = useState<TrackingEventRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Reload the parcel and timeline whenever the search text changes.
  useEffect(() => {
    let active = true;
    const id = parcelId.trim();
    if (!id) {
      setParcel(null);
      setEvents([]);
      setLoadError(null);
      setIsLoading(false);
      return;
    }

    setParcel(null);
    setEvents([]);
    setLoadError(null);
    setIsLoading(true);
    Promise.all([hubApi.findParcelById(id), hubApi.getParcelEvents(id)])
      .then(([found, data]) => {
        if (!active) return;
        setParcel(found);
        setEvents(
          data.map((ev: Record<string, unknown>) => {
            const status =
              typeof ev.status === "string" && ev.status.trim() ? ev.status : "Status unavailable";
            const eventDate = typeof ev.created_at === "string" ? new Date(ev.created_at) : null;
            const createdAt =
              eventDate && !Number.isNaN(eventDate.getTime())
                ? eventDate.toLocaleString()
                : "Time unavailable";
            const hubCode =
              typeof ev.hub_code === "string" && ev.hub_code.trim() ? `Hub ${ev.hub_code}` : "Hub unavailable";

            return {
              title: typeof ev.title === "string" && ev.title.trim() ? ev.title : "Tracking event",
              meta: `${createdAt} · ${hubCode}`,
              status,
              dotClass: status === "Completed" ? "bg-[#059669]" : "bg-[#9CA3AF]",
              badgeClass:
                status === "Completed"
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : "bg-[#F3F4F6] text-[#6B7280]",
            };
          })
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setParcel(null);
        setEvents([]);
        setLoadError(error instanceof Error ? error.message : "Unable to load parcel tracking details.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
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
      <p className="text-sm text-[#6B7280]">
        Current status: {parcel?.parcelStatus || (parcelId.trim() ? "Status unavailable" : "No parcel selected")}
      </p>

      <div className="mt-4 rounded-xl bg-[#F9FAFB] px-6 py-5">
        <div className="relative flex items-start justify-between gap-2">
          <div className="absolute left-[10%] right-[10%] top-4 h-0.5 bg-[#D1D5DB]" />

          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DC2626] bg-white text-[#DC2626]">
              <MapPin className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.origin || "Origin unavailable"}</p>
            <p className="text-[11px] text-[#6B7280]">Origin hub</p>
          </div>

          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9CA3AF] bg-white text-[#6B7280]">
              <Flag className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.destination || "Destination unavailable"}</p>
            <p className="text-[11px] text-[#6B7280]">Destination hub</p>
          </div>
        </div>
      </div>

      {/* Tracking events */}
      <h3 className="mt-6 text-base font-bold text-[#111827]">Tracking events</h3>
      <div className="mt-3 space-y-3">
        {loadError ? (
          <p role="alert" className="rounded-xl bg-[#FEF2F2] px-4 py-3.5 text-sm text-[#B91C1C]">
            {loadError}
          </p>
        ) : isLoading ? (
          <p className="rounded-xl bg-[#F9FAFB] px-4 py-3.5 text-sm text-[#6B7280]">
            Loading tracking events...
          </p>
        ) : events.length > 0 ? (
          events.map((ev) => (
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
          ))
        ) : (
          <p className="rounded-xl bg-[#F9FAFB] px-4 py-3.5 text-sm text-[#6B7280]">
            {parcelId.trim()
              ? "No tracking events found for this parcel."
              : "Enter a parcel ID to view its tracking events."}
          </p>
        )}
      </div>
    </div>
  );
}
