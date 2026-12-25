// Fleet, availability, schedule and route screens share one vehicle record.
import { useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Field, Grid, Heading, Metrics, type Row } from "./Common";
import {
  buses,
  newBus,
  stops,
  time,
  trips,
  conflict,
  job,
  type BusRecord,
} from "./services/fleet";

const lists: Record<string, [string, string[]]> = {
  buses: [
    "Registered Buses",
    ["Bus plate", "Route corridor", "Capacity", "Next depart"],
  ],
  availability: [
    "Parcel capacity",
    ["Bus plate", "Operator", "Route corridor", "Free slots", "Total slots"],
  ],
  schedules: [
    "Service timetable",
    ["Bus plate", "Service days", "Route corridor", "Departure", "Arrival"],
  ],
  routes: [
    "Route network",
    ["Route no.", "Route corridor", "Stops", "Duration"],
  ],
};

// Select the right columns while preserving the vehicle ID after filtering.
function record(bus: BusRecord, index: number, section: string): Row {
  const route = bus.from + " → " + bus.to;
  const action = <Link to={"details?id=" + index}>Edit</Link>;
  const status = bus.status;
  switch (section) {
    case "availability":
      return {
        cells: [
          bus.plate,
          bus.operator,
          route,
          String(bus.slots - bus.used),
          String(bus.slots),
        ],
        status: bus.service,
        action: <Link to={"update?id=" + index}>Edit</Link>,
      };
    case "schedules":
      return {
        cells: [bus.plate, bus.days, route, time(bus.start), time(bus.end)],
        status:
          status === "In Transit"
            ? "Running"
            : status === "Pending"
              ? "Draft"
              : "Planned",
        action,
      };
    case "routes":
      return {
        cells: [
          bus.number,
          route,
          bus.stops.length + " stops",
          bus.duration + " min",
        ],
        status: status === "Pending" ? "Draft" : "Active",
        action: <Link to={"details?id=" + index}>Stops</Link>,
      };
    default:
      return {
        cells: [
          bus.plate,
          route,
          bus.used + " / " + bus.slots + " boxes",
          time(bus.start),
        ],
        status,
        group:
          status === "Pending"
            ? "Pending Approval"
            : status === "In Transit"
              ? status
              : "At Terminal",
        action: <Link to={"details?id=" + index}>Inspect</Link>,
      };
  }
}

// Route the four lists and their detail forms.
export function Fleet() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [, section, page] = pathname.split("/");
  const index = Number(
    params.get("id") ?? (section === "availability" ? 1 : 0),
  );
  const [title, columns] = lists[section];
  if (page)
    return (
      <Editor section={section} index={index} create={page === "register"} />
    );
  return (
    <>
      <Metrics
        items={[
          [
            "Partner Buses",
            43 + buses.length,
            "/buses",
            "42 approved • 6 pending",
          ],
          [
            "Inter-City Routes",
            17 + buses.length,
            "/routes",
            "Covering major SL corridors",
          ],
          ["In Transit Now", 32, "/duty", "Carrying 614 active parcels"],
          ["On-Time Rate", "94.6%", "/schedules", "+2.1% this month"],
        ]}
      />
      <Grid
        title={title}
        total={43 + buses.length}
        columns={columns}
        rows={buses.map((b, i) => record(b, i, section))}
      />
    </>
  );
}

// Keep stop order fixed along the corridor as stops are selected.
function Stops({
  selected,
  change,
}: {
  selected: string[];
  change: (s: string[]) => void;
}) {
  return (
    <div className="col-span-full">
      <h3>Stops in order · Click to add or remove stops · Scroll for more</h3>
      <div className="grid gap-2 sm:grid-cols-3 max-h-36 overflow-auto mt-2">
        {stops.map((stop, i) => {
          const active = selected.includes(stop);
          return (
            <button
              type="button"
              key={stop}
              className={active ? "soft" : "chip"}
              aria-pressed={active}
              onClick={() =>
                change(
                  stops.filter((s) =>
                    s === stop ? !active : selected.includes(s),
                  ),
                )
              }
            >
              {active ? "−" : "+"} {String(i + 1).padStart(2, "0")} {stop}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Edit a draft first, so Back never saves an unfinished form.
function Editor({
  section,
  index,
  create,
}: {
  section: string;
  index: number;
  create: boolean;
}) {
  const navigate = useNavigate();
  const original = buses[index] ?? buses[0];
  const [bus, setBus] = useState(() => (create ? newBus() : { ...original }));
  const [error, setError] = useState("");
  const fleet = section === "buses";
  const availability = section === "availability";
  const schedule = section === "schedules";
  const title = fleet
    ? create
      ? "Vehicle information"
      : "Vehicle record"
    : availability
      ? "Capacity report"
      : schedule
        ? "Service timetable"
        : "Route information";

  // Convert numeric values before calculating parcel capacity.
  function field(
    key: keyof BusRecord,
    label: string,
    type = "text",
    options?: string[],
  ) {
    return (
      <Field
        label={label}
        value={String(bus[key])}
        type={type}
        options={options}
        min={key === "used" ? 0 : 1}
        onChange={(value) =>
          setBus({ ...bus, [key]: type === "number" ? Number(value) : value })
        }
      />
    );
  }

  // Validate capacity, registration and timetable before saving.
  function save(event: FormEvent) {
    event.preventDefault();
    bus.plate = bus.plate.trim().toUpperCase();
    if (
      buses.some((b) => b !== original && b.plate === bus.plate) ||
      (create && bus.plate === original.plate)
    )
      return setError("Plate already registered.");
    if (bus.used > bus.slots)
      return setError("Reserved parcels exceed capacity.");
    if (bus.from.trim().toLowerCase() === bus.to.trim().toLowerCase())
      return setError("Choose distinct terminals.");
    if (
      bus.first > bus.last ||
      ((schedule || availability) && bus.start >= bus.end)
    )
      return setError("Check the service dates and times.");
    if (
      (schedule || availability) &&
      trips.some(
        (t) =>
          t.plate === original.plate &&
          t.status !== "Completed" &&
          conflict({ ...t, start: bus.start, end: bus.end }),
      )
    )
      return setError(
        "This time overlaps another trip for this vehicle or conductor.",
      );
    if (!confirm("Save " + bus.plate + "?")) return;
    if (create) buses.push(bus);
    else {
      for (const trip of trips.filter(
        (t) => t.plate === original.plate && t.status !== "Completed",
      )) {
        Object.assign(trip, { plate: bus.plate, from: bus.from, to: bus.to });
        if (schedule || availability)
          Object.assign(trip, { start: bus.start, end: bus.end });
      }
      if (job.plate === original.plate) job.plate = bus.plate;
      Object.assign(original, bus);
    }
    navigate("/" + section, { state: "Saved " + bus.plate });
  }

  return (
    <section className="panel">
      <Heading
        title={title}
        sub={
          fleet
            ? "Vehicle profile & approval"
            : availability
              ? "Live slot count"
              : schedule
                ? "Times are local to Sri Lanka."
                : "Select corridor stops"
        }
        back={"/" + section}
      />
      <form className="fields" onSubmit={save}>
        {fleet && (
          <>
            {field("plate", "Number plate")}
            {field("number", "Bus route number")}
          </>
        )}
        {section === "routes" && (
          <>
            {field("number", "Route number")}
            <Field label="Route name" value={bus.from + " → " + bus.to} />
          </>
        )}
        {(fleet || section === "routes") && (
          <>
            {field("from", "Start terminal")}
            {field("to", "End terminal")}
            <Stops
              selected={bus.stops}
              change={(stops) => setBus({ ...bus, stops })}
            />
          </>
        )}
        {fleet && (
          <>
            {field("depot", "Home terminal")}
            {field("code", "Depot code")}
            {field("location", "Depot location")}
            {field("contact", "Depot contact number", "tel")}
            {field("slots", "Parcel slots", "number")}
            {field("weight", "Weight limit (kg)", "number")}
            <Field label="Approval status" value={bus.status} />
            {!create && (
              <>
                <Field label="Current load" value={bus.used + " boxes"} />
                {field("operator", "Operator")}
                <Field
                  label="Conductor"
                  value={
                    trips.find((t) => t.plate === bus.plate)?.name ||
                    "Unassigned"
                  }
                />
              </>
            )}
          </>
        )}
        {section === "routes" && (
          <>
            {field("type", "Service type")}
            {field("duration", "Duration (min)", "number")}
          </>
        )}
        {availability && (
          <>
            <Field label="Bus plate" value={bus.plate} />
            {field("service", "Service status", "text", [
              "Available",
              "In Transit",
              "Scheduled",
              "Approved",
              "Blocked",
              "Maintenance",
            ])}
            {field("slots", "Total slots", "number")}
            {field("used", "Reserved slots", "number")}
            <Field label="Free slots" value={bus.slots - bus.used} />
            {field("start", "Next departure", "time")}
          </>
        )}
        {schedule && (
          <>
            <Field label="Route" value={bus.from + " → " + bus.to} />
            {field("days", "Service days", "text", [
              "Daily",
              "Weekdays",
              "Weekends",
            ])}
            {field("start", "Departure", "time")}
            {field("end", "Arrival", "time")}
            {field("first", "Start date", "date")}
            {field("last", "End date", "date")}
          </>
        )}
        <div>
          <button className="primary">
            {fleet
              ? "Save Bus"
              : availability
                ? "Save Status"
                : schedule
                  ? "Save Schedule"
                  : "Save Route"}
          </button>
          <p role="alert" className="text-red-600">
            {error}
          </p>
        </div>
      </form>
    </section>
  );
}
