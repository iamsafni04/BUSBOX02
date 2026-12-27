// Assign eligible operators and explain timetable conflicts before saving.
import { useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Grid, Heading, Field } from "./Common";
import {
  buses,
  operators,
  trips,
  conflict,
  saveTrip,
  time,
  departures,
  type Trip,
} from "./services/fleet";

// Show assignments, including trips confirmed from a specific hub.
export function Dispatch() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  if (pathname === "/assignments/conflict") return <Conflict />;
  if (pathname === "/assignments/new")
    return <Assign original={trips.find((t) => t.id === params.get("trip"))} />;
  return (
    <Grid
      title="Daily dispatch"
      columns={[
        "Bus plate",
        "Conductor",
        "Route corridor",
        "Trip ID",
        "Departure",
      ]}
      rows={trips.map((t) => ({
        cells: [
          t.plate,
          t.name || "Unassigned",
          t.from + " → " + t.to,
          t.id,
          time(t.start),
        ],
        status: t.status,
        action: <Link to={"new?trip=" + t.id}>Edit</Link>,
      }))}
    />
  );
}

// Allow edits to the current trip without reporting it as its own conflict.
function Assign({ original }: { original?: Trip }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [draft, setDraft] = useState<Trip>(
    state?.draft ?? original ?? { ...trips[1], id: "", name: "" },
  );
  const [error, setError] = useState("");
  const bus = buses.find((b) => b.plate === draft.plate);
  const plateOptions = [
    ...new Set([draft.plate, ...buses.map((b) => b.plate)]),
  ];

  // Changing vehicles also selects the matching scheduled departure.
  function select(plate: string) {
    const b = buses.find((b) => b.plate === plate);
    if (b)
      setDraft({
        ...draft,
        plate,
        from: b.from,
        to: b.to,
        start: b.start,
        end: b.end,
      });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.start >= draft.end)
      return setError("Arrival must be after departure.");
    if (
      bus &&
      (["Blocked", "Maintenance"].includes(bus.service) ||
        bus.used >= bus.slots)
    )
      return setError("This bus is blocked or full.");
    const existing = conflict(draft);
    if (existing)
      return navigate("/assignments/conflict", { state: { draft, existing } });
    if (!confirm("Confirm trip for " + draft.name + "?")) return;
    saveTrip({ ...draft, status: "Assigned" });
    navigate("/conductors", { state: "Trip assigned to " + draft.name });
  }

  return (
    <section className="panel">
      <Heading
        title="Bus and conductor"
        sub={
          draft.from +
          " departures • " +
          (bus ? bus.slots - bus.used : "—") +
          " parcel slots free"
        }
        back="/assignments"
      />
      <form className="fields" onSubmit={submit}>
        <Field
          label="Service date"
          type="date"
          value={draft.date}
          onChange={(date) => setDraft({ ...draft, date })}
        />
        <Field label="Schedule" value={draft.from + " → " + draft.to} />
        <Field
          label="Bus plate"
          options={plateOptions}
          value={draft.plate}
          onChange={select}
        />
        <Field
          label="Conductor"
          options={operators.map((o) => o.name)}
          value={draft.name}
          onChange={(name) => setDraft({ ...draft, name })}
        />
        <Field
          label="Departure"
          type="time"
          value={draft.start}
          onChange={(start) => setDraft({ ...draft, start })}
        />
        <Field
          label="Arrival"
          type="time"
          value={draft.end}
          onChange={(end) => setDraft({ ...draft, end })}
        />
        <button className="primary">Confirm Trip</button>
        <Link to="/assignments/conflict">Preview Assignment Conflict</Link>
        <p role="alert">{error}</p>
      </form>
    </section>
  );
}

// Use the submitted values, or the design's example for the preview link.
function Conflict() {
  const { state } = useLocation();
  const existing: Trip = state?.existing ?? trips[1];
  const draft: Trip = state?.draft ?? {
    ...existing,
    id: "",
    start: "16:00",
    end: "20:00",
  };
  const start = [draft.start, existing.start].sort()[1];
  const end = [draft.end, existing.end].sort()[0];
  return (
    <section className="panel">
      <Heading
        title="Overlapping trips"
        sub="Conflict • Pick a free conductor and bus"
        back="/assignments/new"
      />
      <div className="fields">
        <Field label="Conductor" value={draft.name} />
        <Field label="Conflicting vehicle" value={existing.plate} />
        <Field
          label="Existing assignment"
          value={
            existing.id +
            " • " +
            time(existing.start) +
            " – " +
            time(existing.end)
          }
        />
        <Field
          label="Requested trip"
          value={time(draft.start) + " – " + time(draft.end)}
        />
        <Field label="Time overlap" value={time(start) + " – " + time(end)} />
      </div>
      <Link className="primary" state={{ draft }} to="/assignments/new">
        Change assignment
      </Link>
    </section>
  );
}

// Restrict each hub to departures from the conductor's last terminal.
export function Hub() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [destination, setDestination] = useState("All");
  const hub = Object.keys(departures).find((h) =>
    pathname.endsWith(h.toLowerCase()),
  )!;
  const person = operators.find(
    (p) => p.hub === hub && (!params.has("id") || p.id === params.get("id")),
  );
  const options = departures[hub];
  if (!person)
    return (
      <Link to="/conductors">No conductor at this hub. Return to roster</Link>
    );

  // Today’s hub departures use a separate demo day from the historical timetable.
  function assign([to, plate, start]: string[]) {
    if (!person || person.active) return;
    const draft = {
      id: "",
      from: hub,
      to,
      plate,
      name: person.name,
      start,
      end: "23:00",
      date: "2026-12-19",
      status: "Assigned",
    };
    const existing = conflict(draft);
    if (existing)
      return navigate("/assignments/conflict", { state: { existing, draft } });
    if (!confirm("Confirm " + hub + " → " + to + " for " + person.name + "?"))
      return;
    saveTrip(draft);
    navigate("/conductors", { state: "Trip confirmed for " + person.name });
  }

  return (
    <section className="panel">
      <Heading
        title={person.name + " • " + person.id}
        sub={"Last trip completed · " + person.origin + " → " + hub}
        back="/conductors"
      />
      <div className="my-6 rounded-xl p-5 bg-emerald-50">
        <h3>
          {person.active ? "Already assigned" : "Available at " + hub + " Hub"}
        </h3>
        <p>
          {person.active
            ? "Complete the current trip before assigning another."
            : "Only trips starting in " +
              hub +
              " are available. Confirming a trip blocks further assignments."}
        </p>
      </div>
      <div className="row mb-4">
        <h3>Today’s departures</h3>
        <Field
          label="Destination"
          value={destination}
          options={["All", ...options.map((row) => row[0])]}
          onChange={setDestination}
        />
      </div>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              <th>Route</th>
              <th>Bus number</th>
              <th>Departure</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {options
              .filter((row) => destination === "All" || destination === row[0])
              .map((row) => (
                <tr key={row[1]}>
                  <td>
                    {hub} → {row[0]}
                  </td>
                  <td>{row[1]}</td>
                  <td>{row[2]}</td>
                  <td>
                    <button
                      className="primary"
                      disabled={person.active}
                      onClick={() => assign(row)}
                    >
                      Confirm trip
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
