// Depot staff assign existing conductors and monitor fixes sent by their phones.
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Grid, Heading, Metrics } from "./Common";
import { MapPanel } from "./Network";
import { LiveBusMarker } from "@busbox/ui";
import { backend, type Corridor, type Operations, type Trip } from "./services/backend";

export const dispatchPaths = ["/dashboard","/assignments","/assignments/new","/conductors","/monitoring","/maintenance","/availability","/breakdown","/duty","/settings"];
const clock = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Colombo",dateStyle:"medium",timeStyle:"short"});
const running = (trip:Trip) => ["ON_ROUTE","AT_HUB","BREAKDOWN"].includes(trip.status);

// Never substitute the operator's browser position for a missing phone signal.
function PhoneFix({trip}:{trip:Trip}) {
  const fix = trip.gps;
  if (!fix) return <p>Waiting for conductor GPS</p>;
  const age = Date.now() - Date.parse(fix.recorded_at);
  const recent = age >= 0 && age < 120000 && running(trip);
  const lat = Number(fix.latitude), lon = Number(fix.longitude);
  return <div className="row">
    <LiveBusMarker headingDeg={Number(fix.heading_deg ?? 0)} size={32}/>
    <div className="mr-auto">
      <b>{recent ? "Recent signal" : "Last known position"}</b>
      <p>{clock.format(new Date(fix.recorded_at))} · {lat.toFixed(5)}, {lon.toFixed(5)}</p>
    </div>
    <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/?mlat="+lat+"&mlon="+lon+"#map=16/"+lat+"/"+lon}>Open map</a>
  </div>;
}

// Keep one request in flight and stop polling when the operator leaves monitoring.
export function LiveDispatch() {
  const {pathname,search} = useLocation();
  const navigate = useNavigate();
  const [data,setData] = useState<Operations>();
  const [routeId,setRouteId]=useState(new URLSearchParams(search).get("route")||"");
  const [filter,setFilter]=useState("");
  const [routes,setRoutes] = useState<Corridor[]>([]);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [revision,reload] = useState(0);
  const query = new URLSearchParams(search);
  const creating = pathname === "/assignments/new";
  const tracking = pathname === "/monitoring";
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    async function load() {
      try {
        const api = backend();
        const [result, corridors] = await Promise.all([api.operations(), creating ? api.routes() : Promise.resolve([])]);
        if (active) { setData(result); setRoutes(corridors); setError(""); }
      } catch (e) {
        if (active) { setError(e instanceof Error ? e.message : "Unable to load depot."); setData(undefined); }
      } finally {
        if (active && (tracking || ["/dashboard","/assignments","/availability"].includes(pathname))) timer = window.setTimeout(load,15000);
      }
    }
    void load();
    return () => { active=false; window.clearTimeout(timer); };
  },[creating,tracking,revision,pathname]);

  // Require a successful server response before showing the new assignment.
  async function change(write:()=>Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await write();
      if (creating) navigate("/assignments",{state:"Trip assigned."});
      else reload(n=>n+1);
    } catch(e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  // Interpret all wall times as Sri Lanka local time, even on overseas devices.
  function assign(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const read = (name:string) => String(values.get(name));
    const start = read("departure")+":00+05:30";
    const end = read("arrival")+":00+05:30";
    if (!(Date.parse(start)>Date.now() && Date.parse(end)>Date.parse(start))) {
      setError("Choose a future departure and a later arrival. For overnight trips select the next date.");
      return;
    }
    const target=data?.destinations.find(d=>d.name===read("destination"));
    if(!target){setError("Select the receiving depot from the list.");return;}
    if(!window.confirm("Dispatch to "+target.name+"? Only this depot can receive the bus."))return;
    void change(()=>backend().assign(read("bus"),read("route"),read("conductor"),start,end,target.id));
  }

  if (!data) return <>
    {error && (pathname === "/dashboard" || tracking) && <MapPanel live={tracking} tick={0} signals={[]}/>}
    <div className="panel">{error ? <><p role="alert">{error}</p><div className="row mt-3"><button className="soft" onClick={()=>reload(n=>n+1)}>Retry</button><Link to="/buses">My buses</Link><Link to="/network">Network totals</Link></div></> : "Loading depot..."}</div>
  </>;
  const fixed=data.destinations.find(d=>d.id===data.targets[routeId]);
  const active = data.trips.filter(running);
  const incidents = data.trips.filter(t=>t.incident || t.status==="BREAKDOWN");
  const visible = pathname==="/breakdown" ? incidents : pathname==="/duty" ? active :
    tracking ? data.trips.filter(t=>running(t)||t.status==="SCHEDULED") : data.trips;
  if (pathname==="/dashboard") return <DepotDashboard data={data} active={active}/>;
  if (tracking) return <div className="split">
    <MapPanel live tick={0} signals={active} depot={data.depot}/>
    <section className="panel grid gap-4 content-start">
      <h3>Active Bus Trips (Live)</h3><p>Phone GPS ? Updates every 15 seconds</p>
      {!visible.length && <p>No matching trips.</p>}
      {visible.map(t=><article className="panel grid gap-2" key={t.id} style={{borderColor:query.get("id")===t.id?"#dc2626":undefined}}>
        <b>{t.plate} ? {t.route}</b><p>{t.conductor}</p><PhoneFix trip={t}/>
      </article>)}
    </section>
  </div>;
  if (pathname==="/assignments") return <>
    {error && <p role="alert">{error}</p>}
    <Metrics items={[
      ["Available buses",data.fleet.filter(b=>b.available).length,"/availability","Ready for dispatch"],
      ["Conductors",data.conductors.length,"/conductors","Active roster"],
      ["In Transit Now",active.length,"/duty","On duty"],
      ["Open incidents",incidents.length,"/breakdown","Needs review"]
    ]}/>
    <Link className="primary" to="/assignments/new">Assign trip</Link>
    <Link className="soft" to="/availability">Incoming buses ({data.incoming.length})</Link>
    <Grid title="Daily dispatch" extra={<p>{data.depot}</p>} columns={["Bus plate","Conductor","Route corridor","Trip ID","Departure"]}
      rows={visible.map(t=>({cells:[t.plate,t.conductor,t.route+(t.destination?" / "+t.destination:""),t.number,clock.format(new Date(t.departure))],status:t.status,
        action:t.status==="SCHEDULED" && t.destination ? <div className="grid gap-2">
          <button disabled={busy} onClick={()=>{if(window.confirm("Confirm actual departure to "+t.destination+"?"))void change(()=>backend().transfer(t.id,"depart"));}}>Depart</button>
          {Date.parse(t.departure)>Date.now() &&
          <button disabled={busy} onClick={()=>{if(window.confirm("Cancel trip "+t.number+"?")) void change(()=>backend().cancel(t.id));}}>Cancel trip</button>}</div> :
          <Link to={"/monitoring?id="+t.id}>View</Link>}))}/>
    {!visible.length && <p>No matching trips.</p>}
  </>;
  return <div className="grid gap-4 min-w-0">
    {!creating && pathname!=="/conductors" && <section className="panel row">
      <div><h3>{data.depot || "Depot not linked"}</h3><p>{data.operator} · Sri Lanka time</p></div>
      <Link className="primary" to="/assignments/new">Assign trip</Link>
    </section>}
    {error && <p className="panel" role="alert">{error}</p>}
    {!data.depot && <p>Ask the administrator to link this operator to a depot.</p>}
    {pathname==="/settings" && <div className="panel"><h3>Operator account</h3><p>{data.operator} · {data.depot}</p><p>Contact the administrator to change depot or staff access.</p></div>}
    {pathname==="/conductors" && <Grid title="Conductor roster" columns={["Conductor","Depot","Bus plate","Route corridor"]} rows={data.conductors.map(c=>{
      const trip=active.find(t=>t.conductor_id===c.id);
      return {cells:[c.name+" \u00b7 "+c.id.slice(-6),data.depot || "-",trip?.plate || "-",trip?.route || "-"],
        status:trip ? "On trip" : "Registered",action:<Link to={"/assignments/new?conductor="+c.id}>Assign trip</Link>};
    })}/>}
    {creating && <form className="panel grid gap-4" onSubmit={assign}>
      <Heading title="Bus and conductor" sub={(data.depot || "Depot")+" departures / Sri Lanka time"} back="/assignments"/>
      <div className="fields">
      <label>Find route<input type="search" value={filter} onChange={e=>{setFilter(e.target.value);setRouteId("");}} placeholder="Route number or town"/></label>
      <label>Receiving depot<input key={routeId} readOnly={!!fixed} defaultValue={fixed?.name||""} name="destination" required list="targets" autoComplete="off" placeholder="Type depot name or code"/>
        <datalist id="targets">{data.destinations.map(d=><option key={d.id} value={d.name}/>)}</datalist></label>
      <label>Route<select required name="route" value={routeId} onChange={e=>setRouteId(e.target.value)}><option value="">Select a route</option>
        {routes.filter(r=>r.name.toLowerCase().includes(filter.toLowerCase())).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
      <label>Bus<select required name="bus" defaultValue={query.get("bus")||""}><option value="">Select a bus</option>
        {data.fleet.filter(b=>b.available).map(b=><option key={b.id} disabled={!!b.reason} value={b.id}>{b.plate}{b.reason ? " · Workshop" : ""}</option>)}</select></label>
      <label>Registered conductor<select required name="conductor" defaultValue={query.get("conductor") || ""}><option value="">Select conductor</option>
        {data.conductors.map(c=><option key={c.id} value={c.id}>{c.name} · {c.id.slice(-6)}</option>)}</select></label>
      {!data.conductors.length && <p>No active conductor linked to this depot.</p>}

        <label>Departure<input required name="departure" type="datetime-local"/></label>
        <label>Arrival<input required name="arrival" type="datetime-local"/></label>
      </div>
      <button className="primary justify-self-start" disabled={busy || !data.conductors.length}>Confirm assignment</button>
    </form>}
    {pathname==="/availability" && <>
      {data.incoming.map(t=><section key={t.id} className="panel row"><div><h3>{t.plate} from {t.source}</h3><p>{t.number} · Incoming</p></div>
        <button className="primary" disabled={busy} onClick={()=>{if(window.confirm("Has "+t.plate+" arrived here?"))void change(()=>backend().transfer(t.id,"receive"));}}>Confirm arrival</button></section>)}
      <h3>Available now ({data.fleet.filter(b=>b.available).length})</h3>
    </>}
    {["/availability","/maintenance"].includes(pathname) && data.fleet.filter(b=>b.available || (pathname==="/maintenance" && b.reason)).map(b=>
      <section className="panel grid gap-3" key={b.id}>
        <h3>{b.plate} · {b.capacity} parcel capacity</h3>
        <p>{b.reason || (active.some(t=>t.plate===b.plate) ? "On duty" : "Out of workshop")}</p>
        {pathname==="/availability" ? <Link to={"/assignments/new?bus="+b.id}>Assign trip</Link> :
          b.reason ? <button className="soft" disabled={busy} onClick={()=>change(()=>backend().workshop(b.id,null))}>Release from workshop</button> :
          <form className="grid gap-2" onSubmit={e=>{
            e.preventDefault();
            const reason=String(new FormData(e.currentTarget).get("reason")).trim();
            if(reason) void change(()=>backend().workshop(b.id,reason));
          }}><label>Reason<input required name="reason" maxLength={240}/></label><button disabled={busy} className="soft">Send to workshop</button></form>}
      </section>)}
    {["/duty","/breakdown"].includes(pathname) && <>
      <p>Upcoming trips and recent activity</p>
      {!visible.length && <section className="panel">No matching trips.</section>}
      {visible.map(t=><section key={t.id} className="panel grid gap-3">
        <div className="row"><h3>{t.plate} · {t.route}</h3><span className="chip">{t.status}</span></div>
        <b>{t.number} · {t.conductor}</b>
        <p>{clock.format(new Date(t.departure))} → {clock.format(new Date(t.arrival))}</p>
        {t.incident && <p role="alert">{t.incident.location} · {t.incident.description}</p>}

      </section>)}
    </>}
  </div>;
}

// Use the same dashboard structure as the preview, without mixing in sample rows.
function DepotDashboard({data,active}:{data:Operations;active:Trip[]}) {
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Colombo"});
  const time = new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Colombo",hour:"numeric",minute:"2-digit"});
  const now = Date.now();
  const arrivals = data.trips.filter(t=>t.status==="COMPLETED" && day.format(new Date(t.arrival))===day.format(now))
    .sort((a,b)=>Date.parse(b.arrival)-Date.parse(a.arrival));
  const departures = data.trips.filter(t=>t.status==="SCHEDULED" && Date.parse(t.departure)>now);
  return <>
    <Metrics items={[
      ["Available buses",data.fleet.filter(b=>b.available).length,"/availability"],
      ["Active buses",active.length,"/duty"],
      ["Arrived today",arrivals.length,"/assignments"],
      ["Leaving in 1 hour",departures.filter(t=>Date.parse(t.departure)<=now+3600000).length,"/schedules"]
    ]}/>
    <div className="row"><Link className="soft" to="/network">Route and depot directory</Link><Link className="soft" to="/availability">Incoming buses ({data.incoming.length})</Link></div>
    <div className="split">
      <MapPanel live={false} tick={0} signals={active} depot={data.depot}/>
      <div className="grid gap-4 min-w-0">
        <section className="panel">
          <div className="row"><h3>Recent arrivals</h3><Link to="/assignments">Trips →</Link></div>
          <div className="grid grid-cols-3 mt-2 bg-slate-50 p-2 rounded-lg text-xs font-semibold">
            <span>Bus no.</span><span>Route</span><span>Scheduled</span>
          </div>
          {arrivals.slice(0,6).map(t=><Link key={t.id} to="/assignments" className="arrival grid grid-cols-3 gap-1 py-2 text-xs border-b border-gray-100">
            <span>{t.plate}</span><span>{t.route}</span><span>{time.format(new Date(t.arrival))}</span></Link>)}
          {!arrivals.length && <p className="py-4">No completed arrivals today.</p>}
        </section>
        <section className="panel">
          <div className="row"><h3>Next departures</h3><Link to="/schedules">Schedules →</Link></div>
          {departures.slice(0,3).map(t=><Link key={t.id} to="/assignments" className="row py-4 border-b border-gray-100">
            <div className="text-slate-900">{t.plate}<p>{t.route}</p></div>
            <span className="soft">{clock.format(new Date(t.departure))}</span>
          </Link>)}
          {!departures.length && <p className="py-4">No upcoming departures.</p>}
          <p className="mt-3">{data.depot || "Depot not linked"}</p>
        </section>
      </div>
    </div>
  </>;
}
