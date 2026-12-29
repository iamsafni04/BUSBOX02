// Shared interactive OpenStreetMap (Leaflet) map displaying real Sri Lankan road corridors, hubs, and directional 3D buses.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import busTopDownImg from "../assets/bus-topdown.png";
import {
  SRI_LANKA_CENTER,
  SRI_LANKA_HUBS,
  type LatLngPoint,
} from "../data/sriLankaRoads";

/** Road corridor polyline plotted along verified OpenStreetMap Sri Lankan roads. */
export interface OsmRoutePolyline {
  id: string;
  label?: string;
  coordinates: LatLngPoint[];
  color?: string;
  weight?: number;
  dashed?: boolean;
  opacity?: number;
}

/** Live bus marker positioned on real WGS84 coordinates with exact compass heading. */
export interface OsmBusMarker {
  id: string;
  plateNumber: string;
  label: string;
  lat: number;
  lng: number;
  headingDeg: number;
  selected?: boolean;
  popupHtml?: string;
}

/** Hub or stop pin rendered on exact Sri Lankan GPS coordinates. */
export interface OsmHubPin {
  id: string;
  name: string;
  lat: number;
  lng: number;
  tone?: "red" | "green" | "amber";
}

/** Optional roadside incident or accident marker on the map. */
export interface OsmIncidentPin {
  id: string;
  title: string;
  lat: number;
  lng: number;
}

export interface SriLankaOsmMapProps {
  /** Road polylines following real OpenStreetMap highways. */
  routes?: OsmRoutePolyline[];
  /** Live bus markers rotated along their compass bearing. */
  buses?: OsmBusMarker[];
  /** Hub or transit stop pins (defaults to the 5 primary Sri Lankan BusBox hubs). */
  hubs?: OsmHubPin[];
  /** Optional active breakdown / accident callouts. */
  incidents?: OsmIncidentPin[];
  /** Callback fired when a user clicks a bus marker. */
  onSelectBusId?: (busId: string) => void;
  /** CSS height class for the map container (e.g. "h-[460px]"). */
  heightClass?: string;
  /** Whether to auto-fit map bounds to the active routes on initial load. */
  fitRoutes?: boolean;
}

/** Escapes HTML special characters for safe Leaflet marker labels. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Default 5 primary regional BusBox hubs displayed when custom hubs are not provided. */
const DEFAULT_PRIMARY_HUBS: OsmHubPin[] = SRI_LANKA_HUBS.filter((h) =>
  ["CMB-01", "KDY-01", "BCO-01", "JAF-01", "GLE-01"].includes(h.code)
).map((h) => ({
  id: h.code,
  name: h.name.replace(" Transfer Hub", " Hub").replace(" Central Hub", " Hub").replace(" Southern Hub", " Hub").replace(" North Hub", " Hub"),
  lat: h.lat,
  lng: h.lng,
  tone: "red",
}));

/**
 * Renders a live interactive OpenStreetMap map centered on Sri Lanka with real highway routes
 * and smoothly rotating 3D BusBox bus markers.
 */
export function SriLankaOsmMap({
  routes = [],
  buses = [],
  hubs = DEFAULT_PRIMARY_HUBS,
  incidents = [],
  onSelectBusId,
  heightClass = "h-[460px]",
  fitRoutes = true,
}: SriLankaOsmMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const staticLayerRef = useRef<L.LayerGroup | null>(null);
  const busLayerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);
  const onSelectRef = useRef(onSelectBusId);
  onSelectRef.current = onSelectBusId;

  // 1. Initialize the Leaflet OpenStreetMap instance once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SRI_LANKA_CENTER,
      zoom: 7,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    staticLayerRef.current = L.layerGroup().addTo(map);
    busLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure Leaflet recalculates tile bounds cleanly after container layout settles.
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      staticLayerRef.current = null;
      busLayerRef.current = null;
      fittedRef.current = false;
    };
  }, []);

  // 2. Render real OpenStreetMap road polylines, hub pins, and incident alerts.
  useEffect(() => {
    const map = mapRef.current;
    const layer = staticLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const boundsPoints: LatLngPoint[] = [];

    for (const route of routes) {
      if (route.coordinates.length < 2) continue;
      const line = L.polyline(route.coordinates, {
        color: route.color ?? "#DC2626",
        weight: route.weight ?? 4,
        opacity: route.opacity ?? 0.88,
        dashArray: route.dashed ? "8 6" : undefined,
        lineJoin: "round",
        lineCap: "round",
      });
      if (route.label) {
        line.bindTooltip(route.label, { sticky: true });
      }
      line.addTo(layer);
      boundsPoints.push(route.coordinates[0], route.coordinates[route.coordinates.length - 1]);
    }

    for (const hub of hubs) {
      const dotColor =
        hub.tone === "green" ? "#059669" : hub.tone === "amber" ? "#D97706" : "#DC2626";
      const borderColor =
        hub.tone === "green" ? "#A7F3D0" : hub.tone === "amber" ? "#FDE68A" : "#FECACA";

      const icon = L.divIcon({
        className: "busbox-osm-hub-icon",
        html: `<div style="display:inline-flex;align-items:center;gap:5px;background:#FFFFFF;border:1.5px solid ${borderColor};border-radius:9999px;padding:3px 9px;box-shadow:0 2px 6px rgba(17,24,39,0.12);white-space:nowrap;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;color:#111827;transform:translate(-50%,-50%);">
          <span style="width:8px;height:8px;border-radius:9999px;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
          <span>${escapeHtml(hub.name)}</span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker([hub.lat, hub.lng], { icon, interactive: false }).addTo(layer);
      boundsPoints.push([hub.lat, hub.lng]);
    }

    for (const inc of incidents) {
      const icon = L.divIcon({
        className: "busbox-osm-incident-icon",
        html: `<div style="display:inline-flex;align-items:center;gap:5px;background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:9999px;padding:3px 9px;box-shadow:0 2px 6px rgba(17,24,39,0.16);white-space:nowrap;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;color:#92400E;transform:translate(-50%,-50%);">
          <span style="width:8px;height:8px;border-radius:9999px;background:#F59E0B;display:inline-block;"></span>
          <span>${escapeHtml(inc.title)}</span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker([inc.lat, inc.lng], { icon }).addTo(layer);
    }

    if (fitRoutes && !fittedRef.current && boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 12 });
      fittedRef.current = true;
    }
  }, [routes, hubs, incidents, fitRoutes]);

  // 3. Render directional 3D red bus markers independently so GPS updates never recreate road polylines.
  useEffect(() => {
    const layer = busLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    for (const bus of buses) {
      const ring = bus.selected
        ? "box-shadow:0 0 0 3px #DC2626, 0 4px 12px rgba(220,38,38,0.35);background:rgba(254,242,242,0.92);"
        : "box-shadow:0 2px 8px rgba(17,24,39,0.22);background:rgba(255,255,255,0.94);";

      const icon = L.divIcon({
        className: "busbox-osm-bus-icon",
        html: `<div style="display:inline-flex;align-items:center;gap:6px;transform:translate(-18px,-18px);cursor:pointer;">
          <div style="width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;${ring}">
            <img src="${busTopDownImg}" alt="${escapeHtml(bus.plateNumber)}" style="width:28px;height:28px;object-fit:contain;transform:rotate(${Math.round(bus.headingDeg)}deg);transition:transform 250ms ease;" />
          </div>
          <span style="background:#FFFFFF;border:1.5px solid #DC2626;border-radius:9999px;padding:2px 8px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:800;color:#111827;white-space:nowrap;box-shadow:0 2px 6px rgba(17,24,39,0.16);">${escapeHtml(bus.label)}</span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([bus.lat, bus.lng], {
        icon,
        zIndexOffset: bus.selected ? 1000 : 500,
      });

      if (bus.popupHtml) {
        marker.bindPopup(bus.popupHtml);
      }
      marker.on("click", () => {
        onSelectRef.current?.(bus.id);
      });
      marker.addTo(layer);
    }
  }, [buses]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] ${heightClass}`}
    />
  );
}
