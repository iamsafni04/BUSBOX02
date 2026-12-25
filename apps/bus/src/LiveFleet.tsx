// Show only database-backed fleet operations in the connected portal.
import { useEffect, useState, type FormEvent } from "react";
import { PublishedTimes } from "./PublicNetwork";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Grid, Heading, Metrics } from "./Common";
import { backend, type Operations, type Vehicle, type Corridor, type Stop, type Service } from "./services/backend";

// Reload records after a confirmed write so the database stays authoritative.
export function LiveFleet() {
  const {pathname, search} = useLocation();
  const navigate = useNavigate();
  const [ops,setOps] = useState<Operations>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [routes, setRoutes] = useState<Corridor[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [times, setTimes] = useState<Service[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, refresh] = useState(0);
  const network = pathname.startsWith("/routes") || pathname === "/schedules";
  const register = pathname === "/buses/register";
  const id = new URLSearchParams(search).get("id");
  const vehicle = vehicles.find(v => v.id === id);
  const route = routes.find(r => r.id === id);

  // Ignore stale replies after navigation or sign-out.
  useEffect(() => {
    let active = true;
    async function load() {
      const api = backend();
      if (!register && !id) {
        void api.operations().then(result=>{if(active)setOps(result);}).catch(()=>{ /* Fleet reads can work before dispatch is enabled. */ });
      }
      if (network) {
        const rows = await api.routes();
        if (active) setRoutes(rows);
        if (id && rows.some(r => r.id === id)) {
          if (pathname === "/schedules") {
            const entries = await api.timetable(id);
            if (active) setTimes(entries);
          } else {
            const entries = await api.stops(id);
            if (active) setStops(entries);
          }
        }
      } else if (!register) {
        const rows = await api.vehicles();
        if (active) setVehicles(rows);
      }
    }
    load().catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [revision, network, register, pathname, id]);

  // Submit only fields granted by the operator migration.
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const slots = Number(data.get("slots"));
    setError("");
    setBusy(true);
    try {
      const api = backend();
      if (!vehicle && !name) throw Error("Enter a value first.");
      if (!network && (!Number.isInteger(slots) || slots < 1)) throw Error("Enter a positive capacity.");
      const result = route ? await api.addStop(route.id,(stops.at(-1)?.position ?? 0)+1,name)
        : network ? await api.createRoute(name)
        : vehicle ? await api.capacity(vehicle.id,slots)
        : await api.register(name.toUpperCase(), slots);
      if (!result.length) throw Error("No record saved. Check account permissions.");
      form.reset();
      if (vehicle || register) navigate("/buses", {state:"Bus saved."});
      else refresh(n => n+1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setBusy(false);
    }
  }

  const schedule = pathname === "/schedules";
  const trips = ops?.trips ?? [];
  const running = trips.filter(t=>["ON_ROUTE","AT_HUB"].includes(t.status));
  const routeCount = network ? routes.length : new Set(trips.map(t=>t.route)).size;
  const metrics = <Metrics items={[
    ["Partner Buses",ops?.fleet.length ?? (network ? "-" : vehicles.length),"/buses","Registered vehicles"],
    [network ? "Inter-City Routes" : "Assigned Routes",network || ops ? routeCount : "-","/routes","Route network"],
    ["In Transit Now",ops ? running.length : "-","/duty","On duty"],
    ["Upcoming Trips",ops ? trips.filter(t=>t.status==="SCHEDULED").length : "-","/assignments","Scheduled departures"]
  ]}/>;
  if (!network && !register && !id) return <>
    {metrics}
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading fleet...</p>}
    <Grid title="Registered Buses" columns={["Bus plate","Route corridor","Capacity","Next depart"]}
      rows={vehicles.map(v=>{
        const active=running.find(t=>t.plate===v.plate_number);
        const next=trips.find(t=>t.plate===v.plate_number && t.status==="SCHEDULED" && Date.parse(t.departure)>Date.now());
        const reason=ops?.fleet.find(b=>b.id===v.id)?.reason;
        return {cells:[v.plate_number,active?.route ?? next?.route ?? "-",v.parcel_capacity+" parcels",
          next ? new Date(next.departure).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Colombo"}) : "-"],
          status:reason ? "Maintenance" : active ? "In Transit" : next ? "Scheduled" : "Registered",
          action:<Link to={"/buses/details?id="+v.id}>Edit capacity</Link>};
      })}/>
  </>;
  return <>
    {network && !id && metrics}
    <section className="panel grid gap-4">
    {!network && <Heading title={register ? "Vehicle information" : "Bus details"} sub="Parcel capacity" back="/buses"/>}
    {route && <Heading title={route.name} sub={schedule ? "Service timetable" : "Route details"} back={pathname}/>}
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Working…</p>}
    {id && !vehicle && !route && !busy && !error && <p>Record unavailable.</p>}
    {(register || vehicle || (network && !schedule && (!id || route))) &&
      <form className={network ? "grid gap-4" : "fields"} onSubmit={save}>
        {vehicle ? <h3>{vehicle.plate_number}</h3> :
          <label>{route ? "Next roadside stop" : network ? "Route name and direction" : "Bus plate"}
            <input name="name" required maxLength={network ? 120 : 24} />
          </label>}
        {!network && <label>Parcel capacity<input name="slots" type="number" min="1" max="2147483647" required defaultValue={vehicle?.parcel_capacity}/></label>}
        <button className="primary justify-self-start col-span-full" disabled={busy}>{route ? "Add stop" : network ? "Add route" : vehicle ? "Update capacity" : "Register bus"}</button>
      </form>}
    {network && !id && <>
      <h3>{schedule ? "Choose a route" : "My routes"}</h3>
      {!routes.length && !busy && !error && <p>No routes yet.</p>}
      {routes.map(r => <Link key={r.id} className="soft" to={(schedule ? "/schedules" : "/routes/details")+"?id="+r.id}>{r.name}</Link>)}
    </>}
    {schedule && !id && <PublishedTimes/>}

    {route && <Link className="soft" to={"/assignments/new?route="+route.id}>Assign this route</Link>}
    {stops.map(s => <p key={s.position}>{s.position}. {s.roadside_name || "Hub "+s.hub_id}</p>)}
    {schedule && route && !busy && !error && !times.length && <p>No verified timetable entries.</p>}
    {times.map((t,i) => <p key={i}>{t.route_number} · {["","Mon","Tue","Wed","Thu","Fri","Sat","Sun"][t.service_day]} · {t.departure_local} – {t.arrival_local} {t.arrival_day_offset ? "(next day)" : ""} · Sri Lanka · {t.valid_from} to {t.valid_until || "ongoing"}</p>)}
  </section></>;
}
