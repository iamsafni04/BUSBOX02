// Render the dashboard and the simulated fleet feed on the original Figma map.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { LiveBusMarker, SriLankaOsmMap, SRI_LANKA_HUBS, SRI_LANKA_ROAD_CORRIDORS, type OsmHubPin, type OsmRoutePolyline } from "@busbox/ui";
import { Grid, Metrics } from "./Common";
import { arrivals, buses, upcoming, time } from "./services/fleet";
import type { Trip } from "./services/backend";
import island from "./routes.svg";

const FLEET_CORRIDORS: OsmRoutePolyline[] = SRI_LANKA_ROAD_CORRIDORS.map((c) => ({
  id: c.id,
  label: `${c.name} (${c.distanceKm} km)`,
  coordinates: c.coordinates,
  color: "#DC2626",
  weight: 3,
}));
const OVERVIEW_CITIES = new Set(["Colombo", "Kandy", "Batticaloa", "Jaffna", "Matara", "Trincomalee", "Anuradhapura"]);

// Overlay geometry is relative to the Figma map, not the browser viewport.
const lines = [
  [32, 45, 36, 27],
  [35, 9, 32, 46],
  [32, 72, 1, 4],
  [32, 62, 15, 10],
];
// Route coordinates follow the 680 by 505 dashboard map in Figma.
const overviewLines = [
  [33.88,44.85,31.48,28.60],[36.83,6.77,28.53,47.90],
  [33.88,73.44,0.64,4.14],[33.88,62.93,13.56,10.51],
  [33.88,73.44,7.93,20.33],[36.83,6.77,14.59,56.16],
];
const positions = [
  [47.6, 47, 45],
  [51.4, 28, -45],
  [34.3, 76, 180],
  [43, 65, 45],
  [42, 93, 135],
  [36, 7, -45],
];
const colors = [
  "#dc2626",
  "#047857",
  "#111827",
  "#b45309",
  "#2563eb",
  "#2563eb",
];

// Fit the island's reference corridors on open and keep phone fixes separate from hub pins.
function DepotRoadMap({ live, signals, depot }: { live: boolean; signals: Trip[]; depot?: string | null }) {
  const [view, setView] = useState(0);
  const depotName = depot?.trim().toLowerCase().replace(/\s*\([a-z0-9-]+\)$/, "");
  const currentHub = SRI_LANKA_HUBS.find(hub => (
    depotName === hub.city.toLowerCase() || depotName === hub.name.toLowerCase()
  ));
  const hubs = useMemo<OsmHubPin[]>(() => SRI_LANKA_HUBS
    .filter(hub => OVERVIEW_CITIES.has(hub.city) || hub.code === currentHub?.code)
    .map(hub => ({
      id: hub.code,
      name: hub.city,
      lat: hub.lat,
      lng: hub.lng,
      tone: hub.code === currentHub?.code ? "green" : "red",
    })), [currentHub?.code]);
  const markers = signals.flatMap(trip => {
    const fix = trip.gps;
    if (!fix || fix.latitude == null || fix.longitude == null) return [];
    const lat = Number(fix.latitude);
    const lng = Number(fix.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
    const age = Date.now() - Date.parse(fix.recorded_at);
    const heading = Number(fix.heading_deg ?? 0);
    return [{
      id: trip.id,
      plateNumber: trip.plate,
      label: trip.plate + (age >= 0 && age < 120000 ? "" : " (last known)"),
      lat,
      lng,
      headingDeg: Number.isFinite(heading) ? heading : 0,
    }];
  });
  const googleQuery = currentHub ? `${currentHub.lat},${currentHub.lng}` : "Sri Lanka";
  return <section className="panel min-w-0" aria-label="Sri Lanka road map">
    <div className="mb-4 grid gap-2">
      <div className="row flex-wrap">
        <h3>Sri Lanka bus routes</h3>
        {live ? <span className="badge">PHONE GPS</span> : <Link to="/monitoring">Live Monitoring</Link>}
      </div>
      <div className="row flex-wrap">
        <button type="button" className="soft" onClick={() => setView(value => value + 1)}>Show all Sri Lanka</button>
        <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(googleQuery)}`}>Open in Google Maps</a>
      </div>
      {currentHub && <p><span className="text-green-700">●</span> {currentHub.city} depot</p>}
    </div>
    <SriLankaOsmMap key={view} routes={FLEET_CORRIDORS} hubs={hubs} buses={markers} heightClass="h-[420px] sm:h-[480px]"/>
    {!markers.length && <p>{signals.length ? "Waiting for conductor GPS" : "No active bus trips to track."}</p>}
  </section>;
}

// Keep all labels anchored to their vehicle while the panel resizes.
export function MapPanel({ live, tick, signals, depot }: { live: boolean; tick: number; signals?: Trip[]; depot?: string | null }) {
  if (signals) return <DepotRoadMap live={live} signals={signals} depot={depot}/>;
  return (
    <section className="panel">
      <div className="row mb-4">
        <h3>
          {live ? "Sri Lanka BusBox Live Network" : "Sri Lanka bus routes"}
        </h3>
        {live ? (
          <span className="badge">{"DEMO GPS FEED"}</span>
        ) : (
          <Link to="/monitoring">Live Monitoring →</Link>
        )}
      </div>
      <div className={live ? "map" : "map overview-map"}>
        <img
          src={island}
          alt="Sri Lanka"
          className="absolute inset-0 w-full h-full"
        />
        {(live ? lines : overviewLines).map(([left, top, width, height], i) => (
          <img
            key={i}
            alt=""
            src={"/" + (live ? "25" : "05") + "-" + i + ".svg"}
            style={{
              position: "absolute",
              left: left + "%",
              top: top + "%",
              width: width + "%",
              height: height + "%",
            }}
          />
        ))}
        {["Jaffna", "Batticaloa", "Colombo", "Kandy", "Galle", "Moratuwa"].map(
          (city, i) => (
            <small
              key={city}
              style={{
                position: "absolute",
                left: [39, 69, 18, 49, 32, 36][i] + "%",
                top: [4, 55, 69, 59, 94, 82][i] + "%",
              }}
            >
              {city}
            </small>
          ),
        )}
        {!live && <>
          <small className="absolute left-[51%] top-[50%]">Dambulla</small>
          <small className="absolute left-[39%] top-[25%]">Vavuniya</small>
        </>}
        {positions.slice(0, live ? 4 : 6).map(([x, y, angle], i) => {
          const bus = i === 5 ? undefined : buses[i];
          if (live && bus && ["Blocked", "Maintenance"].includes(bus.service))
            return null;
          const plate = bus?.plate ?? "NP-KB-3096";
          const offset = live ? Math.sin(tick / 6) * 1.2 : 0;
          return (
            <Link
              key={i}
              className={!live && i === 3 ? "marker kandy-marker" : "marker"}
              style={{
                left: x + offset + "%",
                top: y - offset + "%",
                color: colors[i],
              }}
              to={
                live
                  ? "/buses/details?id=" + i
                  : i < 4
                    ? "/monitoring?id=" + i
                    : "/assignments"
              }
            >
              <LiveBusMarker headingDeg={angle} size={32} />
              <span
                style={
                  i === 0 || i === 2 || i === 5
                    ? { right: "95%" }
                    : { left: "95%" }
                }
              >
                <strong>{plate}</strong>
                <small>
                  {live
                    ? bus?.used + " boxes"
                    : i < 4
                      ? bus?.from + " → " + bus?.to
                      : i === 4
                        ? "Arrived in Galle"
                        : "Arrived in Jaffna"}
                </small>
              </span>
            </Link>
          );
        })}
      </div>
      <div className="row mt-4">
        <p>{"In transit \u00b7 Arrived \u00b7 Stop"}</p>
        {live ? (
          <a
            href="https://www.google.com/maps/search/Sri+Lanka"
            target="_blank"
            rel="noreferrer"
          >
            Open Google Maps ↗
          </a>
        ) : (
          <p>
            {
              buses
                .slice(0, 4)
                .filter((b) => !["Blocked", "Maintenance"].includes(b.service))
                .length
            }{" "}
            {"active buses shown"}
          </p>
        )}
      </div>
    </section>
  );
}

// Refresh simulated progress locally without requesting device location.
export function Network() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [tick, setTick] = useState(0);
  const live = pathname === "/monitoring";
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setTick((t) => t + 1), 3000);
    return () => clearInterval(timer);
  }, [live]);
  const active = buses
    .slice(0, 4)
    .filter((b) => !["Blocked", "Maintenance"].includes(b.service));
  if (pathname === "/duty")
    return (
      <Grid
        title="Active trips"
        columns={["Bus plate", "Location", "Route corridor"]}
        rows={active.map((b) => ({
          cells: [b.plate, b.location, b.from + " → " + b.to],
          status: b === buses[2] ? "At stop" : "In transit",
          action: <Link to={"/monitoring?id=" + buses.indexOf(b)}>Map</Link>,
        }))}
      />
    );
  return (
    <>
      {!live && (
        <Metrics
          items={[
            ["Registered buses", 43 + buses.length, "/buses"],
            ["Active buses", 28 + active.length, "/duty"],
            ["Arrived today", 12, "/assignments"],
            ["Leaving in 1 hour", 6, "/schedules"],
          ]}
        />
      )}
      <div className="split">
        <MapPanel live={live} tick={tick} />
        {live ? (
          <section className="panel">
            <h3>Active Bus Trips (Live)</h3>
            <p>Simulated stop progress</p>
            {active.map((bus) => {
              const i = buses.indexOf(bus);
              return (
                <Link
                  key={bus.plate}
                  to={"/buses/details?id=" + i}
                  className="block mt-4 bg-slate-50 border border-gray-200 rounded-xl p-4"
                  style={{
                    color: colors[i],
                    borderColor:
                      params.get("id") === String(i) ? colors[i] : undefined,
                  }}
                >
                  <div className="row">
                    {bus.plate}
                    <small>ETA {[80, 55, 25, 40][i] - (tick % 20)}m</small>
                  </div>
                  <div className="my-2">
                    {bus.from} → {bus.to}
                  </div>
                  <p>
                    {bus.location} • {bus.used} parcels
                  </p>
                  <progress
                    className="w-full"
                    style={{ accentColor: colors[i] }}
                    value={[70, 80, 45, 55][i] + (tick % 20)}
                    max={100}
                  />
                </Link>
              );
            })}
          </section>
        ) : (
          <div className="grid gap-4">
            <section className="panel">
              <div className="row">
                <h3>Recent arrivals</h3>
                <Link to="/assignments">Trips →</Link>
              </div>
              <div className="grid grid-cols-4 mt-2 bg-slate-50 p-2 rounded-lg text-xs font-semibold">
                <span>Bus no.</span>
                <span>From</span>
                <span>Arrival hub</span>
                <span>Time</span>
              </div>
              {arrivals.map((row) => (
                <Link
                  to="/assignments"
                  key={row[0]}
                  className="arrival grid grid-cols-4 gap-1 py-2 text-[11px] text-slate-700 border-b border-gray-100"
                >
                  {row.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </Link>
              ))}
            </section>
            <section className="panel">
              <div className="row">
                <h3>Next departures</h3>
                <Link to="/schedules">Schedules →</Link>
              </div>
              {upcoming.map(([plate, route, start]) => (
                <Link
                  to="/schedules"
                  key={plate}
                  className="row py-4 border-b border-gray-100"
                >
                  <div className="text-slate-900">
                    {plate}
                    <p>{route}</p>
                  </div>
                  <span className="soft">{time(start)}</span>
                </Link>
              ))}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
