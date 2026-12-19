// Render the dashboard and the simulated fleet feed on the original Figma map.
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { LiveBusMarker } from "@busbox/ui";
import { Grid, Metrics } from "./Common";
import { arrivals, buses, upcoming, time } from "./services/fleet";
import island from "./routes.svg";

// Overlay geometry is relative to the Figma map, not the browser viewport.
const lines = [
  [32, 45, 36, 27],
  [35, 9, 32, 46],
  [32, 72, 1, 4],
  [32, 62, 15, 10],
];
const positions = [
  [47, 47, 45],
  [50, 28, -45],
  [33, 76, 180],
  [42, 65, 45],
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

// Keep all labels anchored to their vehicle while the panel resizes.
function MapPanel({ live, tick }: { live: boolean; tick: number }) {
  return (
    <section className="panel">
      <div className="row mb-4">
        <h3>
          {live ? "Sri Lanka BusBox Live Network" : "Sri Lanka bus routes"}
        </h3>
        {live ? (
          <span className="badge">● DEMO GPS FEED</span>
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
        {lines.map(([left, top, width, height], i) => (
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
        {positions.slice(0, live ? 4 : 6).map(([x, y, angle], i) => {
          const bus = i === 5 ? undefined : buses[i];
          if (live && bus && ["Blocked", "Maintenance"].includes(bus.service))
            return null;
          const plate = bus?.plate ?? "NP-KB-3096";
          const offset = live ? Math.sin(tick / 6) * 1.2 : 0;
          return (
            <Link
              key={i}
              className="marker"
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
        <p>In transit　 •　 Arrived　 •　 Stop</p>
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
            active buses shown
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
