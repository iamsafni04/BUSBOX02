// Live Bus Tracking page displaying real OpenStreetMap Sri Lankan roads, GPS bus telemetry, receiver OTP, and QR Pass link.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QrCode, Search } from "lucide-react";
import {
  SriLankaOsmMap,
  computeRoadBearingDeg,
  fetchLiveOsmRoadRoute,
  findRoadCorridor,
  resolveSriLankaHub,
  type LatLngPoint,
  type OsmBusMarker,
  type OsmHubPin,
  type OsmRoutePolyline,
} from "@busbox/ui";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import {
  getMyParcels,
  getParcelByBookingId,
  subscribeToParcelTracking,
  type CustomerParcel,
} from "../services/parcelService";

type Props = {
  onCustomerCareClick?: () => void;
};

/** Maps a parcel lifecycle stage to a realistic progress ratio along its highway corridor when no live GPS ping exists yet. */
function progressForStatus(status: string): number {
  if (status === "DELIVERED") return 1;
  if (status === "READY_FOR_COLLECTION") return 0.96;
  if (status === "AT_TRANSFER_HUB") return 0.65;
  if (status === "IN_TRANSIT") return 0.48;
  if (status === "PICKED_UP_ROADSIDE") return 0.2;
  if (status === "AT_ORIGIN_HUB") return 0.05;
  return 0;
}

// Shows the live OpenStreetMap bus location, real road polyline, and handover OTP for a searched Booking ID.
export function LiveTrackingPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get("id") ?? "";

  const [query, setQuery] = useState(initialId);
  const [parcel, setParcel] = useState<CustomerParcel | null>(null);
  const [loading, setLoading] = useState(true);
  const [searched, setSearched] = useState(Boolean(initialId));
  const [liveRoutePts, setLiveRoutePts] = useState<LatLngPoint[] | null>(null);
  const [routeMeta, setRouteMeta] = useState<{ distanceKm: number; durationMin: number } | null>(null);

  // Load requested Booking ID from URL or fall back to the signed-in customer's latest parcel.
  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoading(true);
      try {
        if (initialId) {
          const found = await getParcelByBookingId(initialId);
          if (active) setParcel(found);
        } else if (customer) {
          const list = await getMyParcels(customer.id);
          if (active && list[0]) {
            setParcel(list[0]);
            setQuery(list[0].bookingId);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [initialId, customer]);

  // Subscribe to live status & GPS updates whenever a parcel is being tracked.
  useEffect(() => {
    if (!parcel?.bookingId) return;
    return subscribeToParcelTracking(parcel.bookingId, (updated) => {
      setParcel(updated);
    });
  }, [parcel?.bookingId]);

  // Resolve exact OpenStreetMap Sri Lankan road coordinates for this parcel's origin -> destination corridor.
  const fallbackCorridor = useMemo(() => {
    if (!parcel) return null;
    return findRoadCorridor(parcel.originCity, parcel.destinationCity);
  }, [parcel]);

  // Optionally upgrade road polyline with live OSRM road routing whenever origin/destination changes.
  useEffect(() => {
    if (!parcel) {
      setLiveRoutePts(null);
      setRouteMeta(null);
      return;
    }
    let active = true;
    const orig = resolveSriLankaHub(parcel.originCity);
    const dest = resolveSriLankaHub(parcel.destinationCity);
    if (orig && dest && orig.code !== dest.code) {
      fetchLiveOsmRoadRoute([
        [orig.lat, orig.lng],
        [dest.lat, dest.lng],
      ]).then((res) => {
        if (!active || !res) return;
        setLiveRoutePts(res.coordinates);
        setRouteMeta({ distanceKm: res.distanceKm, durationMin: res.durationMin });
      });
    } else {
      setLiveRoutePts(null);
      setRouteMeta(null);
    }
    return () => {
      active = false;
    };
  }, [parcel?.originCity, parcel?.destinationCity]);

  const activeCoords = liveRoutePts ?? fallbackCorridor?.coordinates ?? [];
  const distanceKm = routeMeta?.distanceKm ?? fallbackCorridor?.distanceKm ?? 0;
  const durationMin = routeMeta?.durationMin ?? fallbackCorridor?.durationMin ?? 0;

  const osmRoutes: OsmRoutePolyline[] = useMemo(() => {
    if (!parcel || activeCoords.length < 2) return [];
    const progress = progressForStatus(parcel.status);
    const splitIdx = Math.max(1, Math.min(activeCoords.length - 1, Math.round(progress * (activeCoords.length - 1))));
    const lines: OsmRoutePolyline[] = [];
    if (progress > 0) {
      lines.push({
        id: "completed-road",
        label: "Completed road segment",
        coordinates: activeCoords.slice(0, splitIdx + 1),
        color: "#059669",
        weight: 5,
      });
    }
    if (splitIdx < activeCoords.length - 1 || progress === 0) {
      lines.push({
        id: "remaining-road",
        label: `${parcel.originCity} → ${parcel.destinationCity}`,
        coordinates: progress > 0 ? activeCoords.slice(splitIdx) : activeCoords,
        color: "#DC2626",
        weight: 4,
        dashed: progress > 0,
      });
    }
    return lines;
  }, [parcel, activeCoords]);

  const osmHubs: OsmHubPin[] = useMemo(() => {
    if (!parcel) return [];
    const pins: OsmHubPin[] = [];
    const orig = resolveSriLankaHub(parcel.originCity);
    const dest = resolveSriLankaHub(parcel.destinationCity);
    if (orig) pins.push({ id: "origin", name: `Origin: ${orig.city}`, lat: orig.lat, lng: orig.lng, tone: "green" });
    if (dest) pins.push({ id: "dest", name: `Dest: ${dest.city}`, lat: dest.lat, lng: dest.lng, tone: "red" });
    return pins;
  }, [parcel]);

  const osmBuses: OsmBusMarker[] = useMemo(() => {
    if (!parcel || activeCoords.length === 0) return [];
    const progress = progressForStatus(parcel.status);
    const idx = Math.min(activeCoords.length - 1, Math.round(progress * (activeCoords.length - 1)));
    const pt = activeCoords[idx];
    const nextPt = activeCoords[Math.min(activeCoords.length - 1, idx + 1)];
    const prevPt = activeCoords[Math.max(0, idx - 1)];

    const lat = parcel.latitude ?? pt[0];
    const lng = parcel.longitude ?? pt[1];
    const roadBearing =
      idx < activeCoords.length - 1
        ? computeRoadBearingDeg(pt, nextPt)
        : computeRoadBearingDeg(prevPt, pt);
    const headingDeg = parcel.latitude != null ? parcel.headingDeg : roadBearing;

    return [
      {
        id: parcel.bookingId,
        plateNumber: parcel.busPlate,
        label: `${parcel.bookingId} · ${parcel.statusLabel}`,
        lat,
        lng,
        headingDeg,
        selected: true,
        popupHtml: `<div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;">
          <strong>${parcel.bookingId}</strong><br/>
          ${parcel.route}<br/>
          Bus: ${parcel.busPlate} · ${parcel.statusLabel}
        </div>`,
      },
    ];
  }, [parcel, activeCoords]);

  // Search for a parcel whenever the user submits a Booking ID.
  async function handleTrackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const found = await getParcelByBookingId(query);
      setParcel(found);
    } finally {
      setLoading(false);
    }
  }

  return (
    <CustomerPortalShell
      title="Live Bus Tracking"
      subtitle="Real OpenStreetMap Sri Lankan highway routing & receiver OTP verification"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Search bar for Booking ID */}
        <form
          onSubmit={handleTrackSubmit}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4"
        >
          <div className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 focus-within:border-[#DC2626] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Booking ID (e.g. BBX-2026-1987)"
              className="w-full bg-transparent text-sm text-[#111827] outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            Track Parcel
          </button>
          {parcel && (
            <span className="rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#DC2626]">
              Tracking: {parcel.bookingId}
            </span>
          )}
        </form>

        {loading ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
            Fetching live parcel tracking data...
          </div>
        ) : !parcel ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
            <p className="text-base font-bold text-[#111827]">
              {searched ? "No parcel found for that Booking ID" : "Enter a Booking ID to track"}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {searched
                ? "Double-check the Booking Number from your receipt or booking confirmation."
                : "Type your BusBox Booking Number above to monitor live bus movement and handover OTP."}
            </p>
          </div>
        ) : (
          /* Left: live OpenStreetMap route | Right: OTP and bus details */
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">{parcel.route}</h2>
                  <p className="text-xs text-[#6B7280]">
                    {parcel.busPlate} · {distanceKm > 0 ? `${distanceKm} km (~${durationMin} min via OSM roads)` : parcel.currentLocation}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>Live · {parcel.statusLabel}</span>
                </span>
              </div>

              <SriLankaOsmMap
                key={parcel.bookingId}
                routes={osmRoutes}
                hubs={osmHubs}
                buses={osmBuses}
                heightClass="h-[380px]"
                fitRoutes
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
                <span>Origin: <strong className="text-[#111827]">{parcel.originCity}</strong></span>
                <span>Destination: <strong className="text-[#111827]">{parcel.destinationCity}</strong></span>
                <span>{parcel.latitude != null ? "Live GPS telemetry active" : "Mapped along verified Sri Lanka OSM highways"}</span>
              </div>
            </div>

            {/* Right card: OTP code and bus details */}
            <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
              <h3 className="text-base font-bold text-[#111827]">Handover &amp; OTP</h3>

              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-center">
                <p className="text-xs font-semibold text-[#DC2626]">
                  Receiver Delivery OTP
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#B91C1C]">
                  {parcel.otpCode}
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  Share this code or show your Receiver QR Pass at handover.
                </p>
                <Link
                  to={`/receiver-pass?id=${encodeURIComponent(parcel.bookingId)}`}
                  className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Open Receiver QR Pass</span>
                </Link>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Receiver</span>
                  <span className="font-semibold text-[#111827]">{parcel.receiverName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Bus Plate</span>
                  <span className="font-semibold text-[#111827]">{parcel.busPlate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Conductor</span>
                  <span className="font-semibold text-[#111827]">{parcel.conductorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Collection</span>
                  <span className="font-semibold text-[#111827]">{parcel.collectionType}</span>
                </div>
                {distanceKm > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Road Distance</span>
                    <span className="font-semibold text-[#111827]">{distanceKm} km</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerPortalShell>
  );
}
