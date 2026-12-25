// Show only database-backed fleet operations in the connected portal.
import { useEffect, useState, type FormEvent } from "react";
import {useTowns} from "./services/useTowns";
import corridors from "./services/corridors.json";
import { PublishedTimes } from "./PublicNetwork";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Grid, Heading, Metrics } from "./Common";
import { backend, session, training, type Candidate, type Operations, type Vehicle, type Corridor, type Stop, type Service } from "./services/backend";

// Reload records after a confirmed write so the database stays authoritative.
export function LiveFleet() {
  const {pathname, search} = useLocation();
  const navigate = useNavigate();
  const [ops,setOps] = useState<Operations>();
  const [depots,setDepots]=useState<{id:string;name:string}[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [routes, setRoutes] = useState<Corridor[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [times, setTimes] = useState<Service[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, refresh] = useState(0);
  const towns=useTowns(pathname.startsWith('/routes'));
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
      } else {
        const result=await api.directory();
        if(active){setVehicles(result.vehicles);setDepots(result.depots);}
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
      if(!network){
        if(!register&&!vehicle)throw Error("Choose an existing bus.");
        await api.saveVehicle(vehicle?.id??null,String(data.get("depot")||"")||null,name.toUpperCase(),slots);
        navigate("/buses",{state:"Bus saved."});
        return;
      }
      const result = route ? await api.addStop(route.id,(stops.at(-1)?.position ?? 0)+1,name)
        : await api.createRoute(name);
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
    ["Partner Buses",network ? ops?.fleet.length??"-" : vehicles.length,"/buses","Registered vehicles"],
    [network ? "Inter-City Routes" : "Assigned Routes",network || ops ? routeCount : "-","/routes","Route network"],
    ["In Transit Now",ops ? running.length : "-","/duty","On duty"],
    ["Upcoming Trips",ops ? trips.filter(t=>t.status==="SCHEDULED").length : "-","/assignments","Scheduled departures"]
  ]}/>;
  if (!network && !register && !id) return <>
    {metrics}
    {session()?.admin&&!training&&<DepotReview onSaved={()=>refresh(n=>n+1)}/>}
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading fleet...</p>}
    <div className="row"><h3>All depots · {vehicles.length} buses</h3><button className="soft" onClick={()=>refresh(n=>n+1)}>Refresh fleet</button></div>
    <Grid title="Registered Buses" columns={["Bus plate","Home depot","Current depot","Route / destination","Capacity","Departure / arrival"]}
      rows={vehicles.map(v=>{
        const clock=(value?:string)=>value?new Date(value).toLocaleString("en-GB",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Colombo"}):"—";
        return {cells:[v.plate_number,v.home||"—",v.status==="In transit"?"In transit":v.depot||"—",
          [v.route,v.destination].filter(Boolean).join(" / ")||"—",v.parcel_capacity+" parcels",clock(v.departure)+" / "+clock(v.arrival)],
          status:v.status||"Unknown",
          action:v.editable?<Link to={"/buses/details?id="+v.id}>Edit capacity</Link>:<span>View only</span>};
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
    {vehicle && !vehicle.editable && <p>Read only · {vehicle.depot} · {vehicle.status}</p>}
    {(register || vehicle?.editable || (network && !schedule && (!id || route))) &&
      <form className={network ? "grid gap-4" : "fields"} onSubmit={save}>
        {register && <label>Register at depot<select name="depot" required>{depots.length>1&&<option value="">Select depot</option>}{depots.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
        {vehicle ? <h3>{vehicle.plate_number}</h3> :
          <label>{route ? "Next roadside stop" : network ? "Route name and direction" : "Bus plate"}
            <input name="name" list={network?"suggestions":undefined} required maxLength={network ? 120 : 24} />
          </label>}
        {network && <datalist id="suggestions">{route?towns.map((t,i)=><option key={i} value={t.town}>{t.postal} {t.district}</option>):corridors.map(([n,a,b])=><option key={n} value={n+" "+a+" → "+b}/>)}</datalist>}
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

// Only authenticated team admins can submit a reviewed set of depot identities.
function DepotReview({onSaved}:{onSaved:()=>void}){
  const [rows,setRows]=useState<Candidate[]>([]);
  const [ids,setIds]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function review(selected:string[]){
    if(selected.length&&!confirm("Approve and link "+selected.length+" selected operators?"))return;
    setBusy(true);
    try{
      const result=await backend().reviewBatch(selected);
      setRows(result);setIds([]);
      setMessage((selected.length?selected.length+" linked. ":"")+result.length+" awaiting review.");
      if(selected.length)onSaved();
    }catch(e){setMessage(e instanceof Error?e.message:"Review failed.");}
    finally{setBusy(false);}
  }
  return <section className="panel grid gap-3">
    <div className="row"><h3>Depot approvals</h3><button disabled={busy} className="soft" onClick={()=>review([])}>Review depots</button></div>
    <p role="status">{message}</p>
    {!!rows.length&&<>
      <button className="soft" disabled={busy} onClick={()=>setIds(ids.length===rows.length?[]:rows.map(r=>r.uid))}>{ids.length===rows.length?"Clear selection":"Select all"}</button>
      <div className="max-h-64 overflow-auto">{rows.map(r=><label key={r.uid} className="flex gap-2 py-2">
        <input type="checkbox" disabled={busy} checked={ids.includes(r.uid)} onChange={e=>setIds(e.target.checked?[...ids,r.uid]:ids.filter(id=>id!==r.uid))}/>
        {r.code} · {r.depot} · {r.login}</label>)}</div>
      <button className="primary" disabled={busy||!ids.length} onClick={()=>review(ids)}>Approve and link ({ids.length})</button>
    </>}
  </section>;
}
