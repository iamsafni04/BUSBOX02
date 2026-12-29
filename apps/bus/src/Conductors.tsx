// Manage the roster and the two conductor registration options.
import { backend, type Staff } from "./services/backend";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, Trash2 } from "lucide-react";
import { Grid, Heading } from "./Common";
import { operators, trips, departures } from "./services/fleet";
import { Hub } from "./Dispatch";

type Person = (typeof operators)[number];

// Show the selected person's profile before dispatching or deleting.
export function Conductors() {
  const { pathname } = useLocation();
  const [person, setPerson] = useState<Person>();
  const [message, setMessage] = useState("");
  if (pathname === "/conductors/add" || pathname === "/conductors/register")
    return <Registration profile={pathname.endsWith("register")} />;
  if (pathname !== "/conductors") return <Hub />;

  // Preserve roster entries referenced by existing trips.
  function remove(p: Person) {
    if (
      p.active ||
      trips.some((t) => t.name === p.name && t.status !== "Completed")
    )
      return setMessage("Complete or reassign this conductor’s trips first.");
    if (!confirm("Remove " + p.name + " from the roster?")) return;
    operators.splice(operators.indexOf(p), 1);
    setMessage(p.name + " removed.");
  }

  // Finishing a trip releases its operator at the arrival terminal.
  function finish(p: Person) {
    if (!confirm("Confirm this trip has arrived?")) return;
    const current = trips.find(
      (t) => t.name === p.name && t.status !== "Completed",
    );
    if (current) {
      current.status = "Completed";
      p.origin = current.from;
      p.hub = current.to;
    }
    p.active = trips.some((t) => t.name === p.name && t.status !== "Completed");
    setPerson(undefined);
    setMessage("Trip completed for " + p.name);
  }

  return (
    <>
      <p role="status" hidden={!message}>
        {message}
      </p>
      <Grid
        title="Conductor roster"
        extra={
          <Link className="primary" to="add">
            + Add New Conductor
          </Link>
        }
        columns={["Conductor", "Contact", "NIC", "Last route", "Location"]}
        rows={operators.map((p) => ({
          cells: [
            p.name + " • " + p.id,
            p.phone,
            p.nic,
            p.origin + " → " + p.hub,
            p.hub,
          ],
          status: p.active ? "Active" : "Available",
          action: (
            <div className="flex gap-4">
              <button
                aria-label={"View " + p.name}
                onClick={() => setPerson(p)}
              >
                <Eye size={18} />
              </button>
              <button
                aria-label={"Delete " + p.name}
                className="link"
                onClick={() => remove(p)}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ),
        }))}
      />
      {person && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setPerson(undefined)}
        >
          <h2>
            {person.name} • {person.id}
          </h2>
          <p>
            {person.phone} • {person.nic}
          </p>
          <p>
            {person.origin} → {person.hub}
          </p>
          <div className="row">
            {person.active ? (
              <button className="primary" onClick={() => finish(person)}>
                Complete trip
              </button>
            ) : departures[person.hub] ? (
              <Link
                className="primary"
                to={person.hub.toLowerCase() + "?id=" + person.id}
              >
                View eligible trips
              </Link>
            ) : (
              <Link to="/assignments/new">Assign Trip</Link>
            )}
            <button className="chip" onClick={() => setPerson(undefined)}>
              Close
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}

// Preview local test images only. The browser discards them when leaving the form.
function Photo({ label, live = false, optional }: { label: string; live?: boolean; optional?:boolean }) {
  const [preview, setPreview] = useState("");
  return (
    <label>
      {label} {!optional && "*"}
      <input
        type="file"
        required={!optional}
        accept="image/jpeg,image/png"
        capture={live ? "user" : undefined}
        onChange={(event) => {
          const input = event.target;
          const file = input.files?.[0];
          setPreview("");
          if (!file) return;
          if (
            !["image/jpeg", "image/png"].includes(file.type) ||
            file.size > 5000000
          ) {
            input.value = "";
            return alert("Choose a JPG or PNG under 5 MB.");
          }
          const reader = new FileReader();
          reader.onload = () => setPreview(String(reader.result));
          reader.readAsDataURL(file);
        }}
      />
      {preview && <img className="mt-2 h-24" src={preview} alt={label} />}
    </label>
  );
}

// Collect either a profile-based or a manually entered conductor record.
function Registration({ profile, roster, current }: { profile: boolean; roster?:Staff[]; current?:Staff }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [saving,setSaving]=useState(false);
  const next =
    "CON-" +
    String(
      Math.max(31, ...(roster?roster.map(p=>Number(p.employee.slice(4))):operators.map((p) => Number(p.id.slice(4))))) + 1,
    ).padStart(3, "0");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) || "").trim();
    const name = profile ? read("name") : read("first") + " " + read("last");
    const id = profile || roster ? read("id") : next;
    const nic = read("nic").toUpperCase();
    if(roster){
      if(saving || !confirm((current?"Save changes to ":"Register ")+name+"?"))return;
      setSaving(true);
      try{
        await backend().saveStaff({id:current?.id,employee:id,name,nic,email:read("email"),phone:read("phone"),enabled:current?.enabled??true});
        navigate("/conductors",{state:(current?"Updated ":"Registered ")+name});
      }catch(e){setError(e instanceof Error?e.message:"Could not save.");setSaving(false);}
      return;
    }
    if (
      operators.some(
        (p) =>
          p.id === id ||
          p.nic === nic ||
          p.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return setError("Conductor already registered.");
    if (!confirm("Register " + name + "?")) return;
    operators.push({
      name,
      id,
      nic,
      email: read("email"),
      phone: read("phone"),
      origin: "Colombo",
      hub: "Colombo",
      active: false,
    });
    navigate("/conductors", { state: "Registered " + name });
  }
  return (
    <section className="panel">
      <Heading
        title={profile ? "Conductor details" : "Conductor registration"}
        sub={roster?"Use test details only. Photo previews are optional and are never stored.":"All fields are required. Use fictional details and test photos only."}
        back="/conductors"
      />
      <form onSubmit={submit}>
        <div className="row mt-6">
          <h3>Personal details</h3>
          {!profile && (
            <Link className="primary" to="/conductors/register">
              Register from profile
            </Link>
          )}
        </div>
        <div className="fields">
          {profile ? (
            <>
              <label>
                Full name
                <input
                  name="name"
                  required
                  pattern=".*\S.*"
                  defaultValue={roster?current?.name:"Nimal Jayasinghe"}
                />
              </label>
              <label>
                Conductor ID
                <input
                  name="id"
                  required
                  pattern="CON-[0-9]+"
                  defaultValue={current?.employee??next}
                />
              </label>
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  required
                  defaultValue={roster?current?.email:"nimal@example.com"}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                First name
                <input name="first" required pattern=".*\S.*" />
              </label>
              <label>
                Last name
                <input name="last" required pattern=".*\S.*" />
              </label>
            </>
          )}
          {roster && !profile && <>
            <label>Conductor ID<input required name="id" pattern="CON-[0-9]+" defaultValue={next}/></label>
            <label>Email address<input required type="email" name="email"/></label>
          </>}
          <label>
            NIC number
            <input
              name="nic"
              pattern="[0-9]{12}|[0-9]{9}[VvXx]"
              required
              defaultValue={roster?current?.nic:profile ? "199800000119" : ""}
            />
          </label>
          <label>
            Contact number
            <input
              name="phone"
              type="tel"
              pattern="0[0-9]{9}"
              required
              defaultValue={roster?current?.phone:profile ? "0770001209" : ""}
            />
          </label>
        </div>
        <h3>Identity verification</h3>
        <p>
          Upload both sides of the NIC and take a current photo. These demo
          files stay on this page.
        </p>
        <div className="grid sm:grid-cols-3 gap-5 my-6">
          <Photo optional={!!roster} label="NIC front photo" />
          <Photo optional={!!roster} label="NIC back photo" />
          <Photo optional={!!roster} label="Live photo" live />
        </div>
        <p role="alert">{error}</p>
        <button disabled={saving} className="primary mr-4">
          {current?"Save changes":profile ? "Register Conductor" : "Save Conductor"}
        </button>
        <Link className="chip" to="/conductors">
          Cancel
        </Link>
      </form>
    </section>
  );
}

// Reuse the original registration forms and keep all access scoped to the signed-in depot.
export function StaffPortal(){
  const {pathname,search}=useLocation();
  const [rows,setRows]=useState<Staff[]>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState("");
  const [person,setPerson]=useState<Staff>();
  const editId=new URLSearchParams(search).get("edit");
  useEffect(()=>{
    let active=true;
    backend().roster().then(data=>{if(active)setRows(data);}).catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[]);
  if(!rows)return <section className="panel">{error||"Loading roster…"}</section>;
  const current=rows.find(p=>p.id===editId);
  if(editId&&!current)return <p>Conductor unavailable at this depot.</p>;
  if(pathname!=="/conductors")return <Registration roster={rows} current={current} profile={pathname.endsWith("register")}/>;

  // Keep past assignments intact when a conductor leaves the roster.
  async function toggle(p:Staff){
    if(!confirm((p.enabled?"Deactivate ":"Activate ")+p.name+"?"))return;
    setBusy(true);setError("");
    try{
      await backend().saveStaff({...p,enabled:!p.enabled});
      setRows(await backend().roster());
      setPerson(undefined);
    }catch(e){setError(e instanceof Error?e.message:"Unable to update.");}
    finally{setBusy(false);}
  }
  return <>
    {error&&<p role="alert">{error}</p>}
    <label>Find conductor<input type="search" placeholder="Name, employee ID or phone" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <Grid title="Conductor roster" extra={<Link className="primary" to="/conductors/add">+ Add New Conductor</Link>}
      columns={["Conductor","Contact","NIC","Employee ID"]}
      rows={rows.filter(p=>[p.name,p.employee,p.phone].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(p=>({
        cells:[p.name,p.phone,"••••"+p.nic.slice(-4),p.employee],
        status:!p.enabled?"Inactive":p.ready?"Active":"Pending profile",
        action:<div className="flex gap-3">
          <button aria-label={"View "+p.name} onClick={()=>setPerson(p)}><Eye size={18}/></button>
          <Link to={"/conductors/register?edit="+p.id}>Edit</Link>
          <button disabled={busy} onClick={()=>toggle(p)}>{p.enabled?"Deactivate":"Activate"}</button>
          {p.enabled&&p.ready&&p.profile_id&&<Link to={"/assignments/new?conductor="+p.profile_id}>Assign trip</Link>}
        </div>
      }))}/>
    {!rows.length&&<p>No staff records yet. Add your first conductor.</p>}
    {person&&<dialog ref={node=>{if(node&&!node.open)node.showModal();}} onClose={()=>setPerson(undefined)}>
      <h2>{person.name} · {person.employee}</h2>
      <p>{person.phone} · {person.email}</p><p>NIC {person.nic}</p>
      <button className="chip" onClick={()=>setPerson(undefined)}>Close</button>
    </dialog>}
  </>;
}
