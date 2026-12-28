// Hub Parcel Details page displaying live Supabase parcel metadata and chronological parcel_events.
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ParcelDetailsPageProps {
  parcelId?: string;
  source?: "customer" | "conductor";
  onBack?: () => void;
  onViewRoute?: () => void;
}

interface ParcelEventRow {
  id: string;
  title: string;
  created_at: string;
}

export function ParcelDetailsPage({
  parcelId = "",
  source = "customer",
  onBack,
  onViewRoute,
}: ParcelDetailsPageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [events, setEvents] = useState<ParcelEventRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!parcelId) return;
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([hubApi.findParcelById(parcelId), hubApi.getParcelEvents(parcelId)])
      .then(([parcelData, eventsData]) => {
        if (!active) return;
        setParcel(parcelData);
        setEvents(eventsData as ParcelEventRow[]);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load parcel details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onViewRoute}
          className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
        >
          View Assigned Route
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs font-medium text-[#6B7280]">
          Loading parcel details...
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-6 py-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">PARCEL ID</p>
          <h2 className="mt-0.5 text-2xl font-extrabold text-[#111827]">
            {parcel?.bookingNumber || parcelId || "No parcel selected"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
            {source === "conductor" ? "Conductor Handover" : "Customer Booking"}
          </span>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
            {parcel?.parcelStatus ?? "Not Found"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Sender and receiver</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#6B7280]">Sender</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.sender ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Receiver</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.receiver ?? "—"}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Parcel and route</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs text-[#6B7280]">Parcel description</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.description ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Weight</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {parcel?.weightKg != null ? `${parcel.weightKg} kg` : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Dimensions</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.dimensions ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Origin</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Destination</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Assigned Bus</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.bus ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Created / Updated</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.timestamp ?? "—"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Parcel journey</h3>
            <div className="mt-4 space-y-4">
              {events.length > 0 ? (
                events.map((ev, idx) => (
                  <div key={ev.id} className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${idx === 0 ? "bg-[#DC2626]" : "bg-[#9CA3AF]"}`} />
                    <div>
                      <p className="text-sm font-bold text-[#111827]">{ev.title}</p>
                      <p className="text-xs text-[#6B7280]">{new Date(ev.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#6B7280]">No live tracking events recorded for this parcel yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
