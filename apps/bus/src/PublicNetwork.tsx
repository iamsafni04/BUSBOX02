// Public totals and published timetables are separate from private dispatch tools.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bus, CalendarDays, MapPin, Users } from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import { ntcSource, references } from "./services/timetable";

// Keep the official archive available even when Supabase is offline.
export function PublishedTimes() {
  const [from,setFrom] = useState("Matara");
  const [days,setDays] = useState("Tue-Thu");
  const selected = references.find(r=>r.from===from && r.days===days)!;
  return <section className="panel grid gap-4">
    <div className="row">
      <div><h3>SLTB timetable archive · EX-1-1</h3>
        <p>NTC document dated 15 January 2016 · Sri Lanka time</p></div>
      <a href={ntcSource} target="_blank" rel="noreferrer">Official PDF ↗</a>
    </div>
    <p>Historical times only. Confirm today's service with the depot before travelling or assigning a bus.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Direction<select value={from} onChange={e=>setFrom(e.target.value)}>
        <option value="Matara">Matara → Maharagama</option>
        <option value="Maharagama">Maharagama → Matara</option>
      </select></label>
      <label>Service days<select value={days} onChange={e=>setDays(e.target.value)}>
        <option value="Tue-Thu">Tuesday – Thursday</option>
        <option value="Fri-Sat">Friday – Saturday</option>
        <option value="Sun-Mon">Sunday – Monday</option>
      </select></label>
    </div>
    <p>{selected.times.length} departure times · {selected.from} to {selected.to}</p>
    <div className="overflow-auto max-h-96"><table>
      <thead><tr><th>Route</th><th>Departure</th><th>Arrival</th></tr></thead>
      <tbody>{selected.times.map(pair=>{
        const [start,end]=pair.split(" - ");
        return <tr key={pair}><td>EX-1-1</td><td>{start}</td><td>{end}</td></tr>;
      })}</tbody>
    </table></div>
  </section>;
}

// Fetch only the signed-out totals allowed by the team's public database policies.
export function PublicNetwork() {
  const [counts,setCounts]=useState<(number|null)[]>([]);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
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
      <div className="row mb-5"><div><h2>Bus network</h2><p>Live Supabase totals · Public records only</p></div>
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
      <PublishedTimes/>
    </main>
    <CustomerCareButton onClick={()=>alert("Contact your depot administrator for operator access.")}/>
  </div>;
}
