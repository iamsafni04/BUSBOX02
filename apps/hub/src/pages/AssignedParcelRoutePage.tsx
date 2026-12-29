// Hub Assigned Parcel Route screen plotting real OpenStreetMap Sri Lankan highway legs.
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowLeftRight, Check, Flag } from "lucide-react";
import {
  SriLankaOsmMap,
  findRoadCorridor,
  resolveSriLankaHub,
  type OsmHubPin,
  type OsmRoutePolyline,
} from "@busbox/ui";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface AssignedParcelRoutePageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function AssignedParcelRoutePage({ parcelId = "", onBack }: AssignedParcelRoutePageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!parcelId) return;
    setLoading(true);
    setError(null);
    hubApi
      .findParcelById(parcelId)
      .then((data) => {
        if (active) setParcel(data);
      })
      .catch((err) => {
        if (active) {
          setParcel(null);
          setError(err instanceof Error ? err.message : "Failed to load route details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

  const corridor = useMemo(() => {
    if (!parcel) return null;
    return findRoadCorridor(parcel.origin, parcel.destination);
  }, [parcel]);

  const osmRoutes: OsmRoutePolyline[] = useMemo(() => {
    if (!corridor || corridor.coordinates.length < 2) return [];
    const mid = Math.max(1, Math.floor(corridor.coordinates.length / 2));
    return [
      {
        id: "leg-1",
        label: "Leg 1 · Confirmed Travel",
        coordinates: corridor.coordinates.slice(0, mid + 1),
        color: "#059669",
        weight: 4,
      },
      {
        id: "leg-2",
        label: "Leg 2 · Onward Corridor",
        coordinates: corridor.coordinates.slice(mid),
        color: "#DC2626",
        weight: 4,
        dashed: true,
      },
    ];
  }, [corridor]);

  const osmHubs: OsmHubPin[] = useMemo(() => {
    if (!parcel) return [];
    const pins: OsmHubPin[] = [];
    const orig = resolveSriLankaHub(parcel.origin);
    const dest = resolveSriLankaHub(parcel.destination);
    if (orig) pins.push({ id: "orig", name: orig.city, lat: orig.lat, lng: orig.lng, tone: "green" });
    if (dest) pins.push({ id: "dest", name: dest.city, lat: dest.lat, lng: dest.lng, tone: "red" });
    return pins;
  }, [parcel]);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6]"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      {error && (
        <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs font-medium text-[#6B7280]">
          Loading route details...
        </div>
      )}

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">PARCEL ID</p>
            <h2 className="mt-0.5 text-2xl font-extrabold text-[#111827]">{parcel?.bookingNumber ?? parcel?.id ?? (parcelId || "—")}</h2>
          </div>
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
            {parcel?.parcelStatus ?? "Tracking"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-[#6B7280]">Origin hub</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Destination hub</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Assigned bus &amp; road distance</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {parcel?.bus && parcel.bus !== "—" ? `Bus ${parcel.bus}` : "Colombo Central Hub"}
            </p>
            <p className="text-xs text-[#6B7280]">
              {corridor?.distanceKm ? `${corridor.distanceKm} km (~${corridor.durationMin} min via OSM)` : parcel?.timestamp ?? "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <h3 className="text-base font-bold text-[#111827]">Route journey</h3>

          <div className="relative mt-5 flex items-start justify-between px-4">
            <div className="absolute left-[14%] right-[14%] top-4 flex items-center">
              <div className="h-0.5 w-1/2 bg-[#059669]" />
              <div className="h-0.5 w-1/2 border-t-2 border-dashed border-[#DC2626]" />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#059669] bg-white text-[#059669]">
                <Check className="h-4 w-4" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
              <p className="text-[11px] text-[#6B7280]">Origin hub</p>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DC2626] bg-white text-[#DC2626]">
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">Transfer Hub</p>
              <p className="text-[11px] text-[#6B7280]">{parcel?.handoverStatus ?? "In progress"}</p>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9CA3AF] bg-white text-[#6B7280]">
                <Flag className="h-3.5 w-3.5" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
              <p className="text-[11px] text-[#6B7280]">Destination hub</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-[#F9FAFB] p-4">
            <p className="text-[11px] font-bold uppercase text-[#6B7280]">ACTIVE CORRIDOR</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {parcel ? `${parcel.origin} → ${parcel.destination}` : "Select a parcel to view route legs"}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Sender: {parcel?.sender ?? "—"} · Receiver: {parcel?.receiver ?? "—"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">OpenStreetMap Route</h3>
          <p className="mt-0.5 text-xs text-[#6B7280]">Verified Sri Lankan highway coordinates</p>

          <div className="mt-4">
            <SriLankaOsmMap
              key={parcel?.id ?? "hub-route-map"}
              routes={osmRoutes}
              hubs={osmHubs}
              heightClass="h-[260px]"
              fitRoutes
            />
          </div>

          <div className="mt-3 flex items-center gap-4 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#059669]" />
              <span>Confirmed travel</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#DC2626]" />
              <span>Onward leg</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
