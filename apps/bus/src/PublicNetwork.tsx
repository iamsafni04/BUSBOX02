// Public totals and directory references are separate from private dispatch tools.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bus, CalendarDays, MapPin, Users } from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import {training} from "./services/backend";
import {useTowns} from "./services/useTowns";
import depots from "./services/depots.json";
import routes from "./services/corridors.json";

// Display directory matches without treating postal coordinates as bus stops.
function Directory(){
  const towns=useTowns();
  const [query,setQuery]=useState("");
  const match=(value:string)=>value.toLowerCase().includes(query.trim().toLowerCase());
  const places=towns.filter(t=>match([t.town,t.postal,t.district,t.province].join(" ")));
  return <section className="panel grid gap-4 mb-5">
    <h3>{towns.length.toLocaleString("en-US")} postal locations · {depots.length} depots · {routes.length} route references</h3>
    <label>Search directory<input type="search" list="directory" placeholder="Kandy, BT, 48-1 or postal code" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <datalist id="directory">{depots.map(d=><option key={d.code} value={d.name}>{d.code}</option>)}{routes.map(([no,a,b])=><option key={no} value={no}>{a} to {b}</option>)}</datalist>
    <div className="grid gap-4 md:grid-cols-3">
      <div><h3>NTC route references</h3><p>Historical records. Select a route for its source.</p>
        {routes.filter(r=>match(r.slice(0,3).join(" "))).map(([no,a,b,url])=><a className="block py-2" key={no} href={url} target="_blank" rel="noreferrer">{no} · {a} – {b}</a>)}</div>
      <div><a href="https://sltb.lk/contactUs/depots">SLTB depot directory</a>
        {training && <p>Generated plates · Local only</p>}
        <div className="max-h-64 overflow-auto">{depots.filter(d=>match([d.name,d.code,d.region,training?d.plate:""].join(" "))).map(d=><div className="py-2" key={d.code}><b>{d.code} · {d.name}</b><p>{d.region}{training?" · "+d.plate:""}</p></div>)}</div></div>
      <div><a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <p>{places.length} matches · Approximate locations</p>
        <div className="max-h-64 overflow-auto">{places.map((t,i)=><div key={i} className="py-2"><b>{t.town} · {t.postal}</b><p>{t.district} · {t.lat}, {t.lon}</p></div>)}</div></div>
    </div>
  </section>;
}

// Fetch only the signed-out totals allowed by the team's public database policies.
export function PublicNetwork() {
  const [counts,setCounts]=useState<(number|null)[]>([]);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    if(training)return;
    let current=true;
    setCounts([]);
    setError("");
    import("./services/busSupabase").then(api=>api.networkCounts()).then(rows=>{if(current)setCounts(rows);})
      .catch(()=>{if(current)setError("Live totals unavailable. Check the project connection.");});
    return ()=>{current=false;};
  },[refresh]);
  return <div className="min-h-screen">
    <header className="row"><PortalLogo/><Link className="primary" to="/login">Operator sign in</Link></header>
    <main className="max-w-6xl mx-auto px-4 pt-6 pb-28">
      {!training && <><div className="row mb-5"><div><h2>Bus network</h2><p>Live Supabase totals · Public records only</p></div>
        <button className="soft" onClick={()=>setRefresh(n=>n+1)}>Refresh</button></div>
      {error && <p role="alert">{error}</p>}
      <div className="metrics">
        {["Registered buses","Active trips","Shared hubs","Trip assignments"].map((label,i)=>{
          const Icon=[Bus,CalendarDays,MapPin,Users][i];
          return <section className="panel overview" key={label}>
            <p>{label}</p><Icon/><h1>{counts[i] ?? (counts.length||error ? "—" : "…")}</h1>
          </section>;
        })}
      </div>
      </>}
      <Directory/>
    </main>
    <CustomerCareButton onClick={()=>alert("Contact your depot administrator for operator access.")}/>
  </div>;
}
