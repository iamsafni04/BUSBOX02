// Handle breakdown recovery, workshop updates and the operator profile.
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Field, Grid, Heading } from "./Common";
import { buses, incident, job, profile, time, trips } from "./services/fleet";

// Reserve one replacement for the five parcels on incident BR-014.
function Breakdown({ available }: { available: boolean }) {
  const navigate = useNavigate();
  function replace(plate: string, start: string) {
    if (
      incident.replacement ||
      !confirm("Transfer all five parcels to " + plate + "?")
    )
      return;
    incident.replacement = plate;
    buses.push({
      ...buses[0],
      plate,
      start,
      from: "Dambulla",
      to: "Batticaloa",
      location: "Dambulla",
      used: 5,
      status: "Scheduled",
      service: "Scheduled",
      depot: "Dambulla",
    });
    trips.push({
      id: "T-108R",
      plate,
      start,
      from: "Dambulla",
      to: "Batticaloa",
      end: "15:30",
      date: "2026-12-19",
      status: "Assigned",
      name: "Relief crew",
    });
    navigate("/breakdown", { state: "Replacement bus assigned • " + plate });
  }

  if (available && !incident.replacement)
    return (
      <>
        <div className="mb-4">
          <Heading
            title="Assign another trip"
            sub="T-108 • Dambulla → Batticaloa • 5 parcels • Available buses only"
            back="/breakdown"
          />
        </div>
        <Grid
          title="Available Buses"
          columns={["Bus plate", "Location", "Available from"]}
          rows={incident.options.map(([plate, start]) => ({
            cells: [plate, "Dambulla", time(start)],
            status: "Available",
            action: (
              <button className="primary" onClick={() => replace(plate, start)}>
                Assign bus
              </button>
            ),
          }))}
        />
      </>
    );
  return (
    <section className="panel grid gap-6">
      <h3>Breakdown incident • BR-014</h3>
      <strong>WP-ND-4578 / Trip T-108 / Dambulla bus stand</strong>
      <p>Engine overheating reported at 10:20 AM. The bus is out of service.</p>
      {incident.replacement ? (
        <Link to="/assignments">
          5 parcels reassigned to {incident.replacement} →
        </Link>
      ) : (
        <>
          <p>5 parcels are waiting for a replacement bus.</p>
          <Link
            className="primary justify-self-start"
            to="/breakdown/available"
          >
            Assign Another Trip
          </Link>
        </>
      )}
    </section>
  );
}

// Save workshop changes only after the operator confirms the new status.
function Maintenance() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState({ ...job });
  const index = buses.findIndex((b) => b.plate === draft.plate);
  function save(event: FormEvent) {
    event.preventDefault();
    if (index < 0 || !confirm("Save this work order?")) return;
    Object.assign(job, draft);
    if (job.status === "In progress") buses[index].service = "Maintenance";
    if (job.status === "Completed") buses[index].service = "Available";
    navigate("/dashboard", { state: "Work order saved for " + job.plate });
  }
  return (
    <section className="panel">
      <Heading
        title="Service work order"
        sub="Workshop jobs & readiness"
        back="/dashboard"
      />
      <form className="fields" onSubmit={save}>
        <Field
          label="Bus plate"
          options={buses.map((b) => b.plate)}
          value={draft.plate}
          onChange={(plate) => setDraft({ ...draft, plate })}
        />
        <Field
          label="Service task"
          value={draft.task}
          onChange={(task) => setDraft({ ...draft, task })}
        />
        <Field
          label="Due date"
          type="date"
          value={draft.due}
          onChange={(due) => setDraft({ ...draft, due })}
        />
        <Field
          label="Assigned workshop"
          value={draft.workshop}
          onChange={(workshop) => setDraft({ ...draft, workshop })}
        />
        <Field
          label="Work order status"
          value={draft.status}
          options={["Scheduled", "In progress", "Completed"]}
          onChange={(status) => setDraft({ ...draft, status })}
        />
        <Field
          label="Return to service"
          value={draft.release}
          onChange={(release) => setDraft({ ...draft, release })}
        />
        <button className="primary">Save Work Order</button>
        <Link to={"/availability/update?id=" + index}>Update Availability</Link>
      </form>
    </section>
  );
}

// Account preferences are local to this demo and do not change the sign-in email.
function Settings() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState({ ...profile });
  function save(event: FormEvent) {
    event.preventDefault();
    Object.assign(profile, draft);
    navigate("/settings", {
      state: "Profile updated. Demo sign-in email is unchanged.",
    });
  }
  return (
    <section className="panel">
      <Heading
        title="Account details"
        sub="Update your operator account details."
        back="/dashboard"
      />
      <form className="fields" onSubmit={save}>
        <Field
          label="Full name"
          value={draft.name}
          onChange={(name) => setDraft({ ...draft, name })}
        />
        <Field
          label="Work email"
          type="email"
          value={draft.email}
          onChange={(email) => setDraft({ ...draft, email })}
        />
        <Field
          label="Phone number"
          type="tel"
          value={draft.phone}
          onChange={(phone) => setDraft({ ...draft, phone })}
        />
        <Field
          label="Language"
          value={draft.language}
          options={["English", "Sinhala", "Tamil"]}
          onChange={(language) => setDraft({ ...draft, language })}
        />
        <Field label="Time zone" value={draft.zone} />
        <button className="primary">Save Changes</button>
      </form>
    </section>
  );
}

// Match the final operational routes to their individual forms.
export function Operations() {
  const { pathname } = useLocation();
  if (pathname === "/settings") return <Settings />;
  if (pathname === "/maintenance") return <Maintenance />;
  return <Breakdown available={pathname.endsWith("available")} />;
}
