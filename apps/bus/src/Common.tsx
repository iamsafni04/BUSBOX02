// Reusable form controls, summary cards and searchable operations tables.
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BackIconButton } from "@busbox/ui";
import { Bus, ListFilter, MapPin } from "lucide-react";

// Use the shared back arrow with an explicit destination for direct links.
export function Heading({
  title,
  sub,
  back,
}: {
  title: string;
  sub: string;
  back: string;
}) {
  const navigate = useNavigate();
  return (
    <div className="row">
      <div>
        <h3>{title}</h3>
        <p>{sub}</p>
      </div>
      <BackIconButton onClick={() => navigate(back)} />
    </div>
  );
}

// Use native constraints and a visible label on every field.
export function Field({
  label,
  value,
  type = "text",
  options,
  onChange,
  min = 1,
  max,
}: {
  label: string;
  value: string | number;
  type?: string;
  options?: string[];
  onChange?: (value: string) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      {label}
      {options ? (
        <select
          required
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        >
          {!value && <option value="">Select</option>}
          {options.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          required
          readOnly={!onChange}
          value={value}
          min={type === "number" ? min : undefined}
          max={max}
          pattern={
            type === "tel"
              ? "[+]?[0-9 ]{9,16}"
              : type === "text"
                ? ".*\\S.*"
                : undefined
          }
          onChange={(e) => onChange?.(e.target.value)}
        />
      )}
    </label>
  );
}

// Link each headline statistic to its underlying operations page.
export function Metrics({
  items,
}: {
  items: [string, string | number, string, string?][];
}) {
  return (
    <div className="metrics">
      {items.map(([label, value, path, hint], i) => {
        const Icon = i % 2 ? MapPin : Bus;
        return (
          <Link
            className={hint ? "panel stat" : "panel overview"}
            key={label}
            to={path}
          >
            <div className="row">
              <p>{label}</p>
              {hint ? <span className="parcel-icon"><img src="/parcel.svg" alt="" /></span> : <Icon size={19} />}
            </div>
            <h1
              style={{
                color: hint
                  ? "#111827"
                  : ["#111827", "#047857", "#2563eb", "#dc2626"][i],
              }}
            >
              {value}
            </h1>
            {hint && <small className="text-emerald-700">{hint}</small>}
          </Link>
        );
      })}
    </div>
  );
}

export type Row = {
  cells: string[];
  status: string;
  action: ReactNode;
  group?: string;
};

// Combine a text search and status tabs without changing the underlying data.
export function Grid({
  title,
  columns,
  rows,
  extra,
  total,
}: {
  title: string;
  columns: string[];
  rows: Row[];
  extra?: ReactNode;
  total?: number;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [show, setShow] = useState(false);
  const choices = [
    "All",
    ...new Set(rows.map((row) => row.group || row.status)),
  ];
  const visible = rows.filter(
    (row) =>
      (filter === "All" || filter === (row.group || row.status)) &&
      [...row.cells, row.status]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="panel">
      <div className="row">
        <div className="row">
          {title === "Registered Buses" && (
            <img src="/fleet-bus.svg" alt="" />
          )}
          <div>
            <h3>{title}</h3>
            {title === "Registered Buses" && <p>Active vehicles & status</p>}
          </div>
        </div>
        {extra}
        <button className="chip" onClick={() => setShow(!show)}>
          <ListFilter size={16} />
          Filters
        </button>
      </div>
      {show && (
        <input
          aria-label="Search records"
          placeholder="Search records"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      <div className="row my-4">
        {choices.map((choice) => (
          <button
            key={choice}
            className={"chip " + (filter === choice ? "selected" : "")}
            onClick={() => setFilter(choice)}
          >
            {choice === "All" && title === "Registered Buses"
              ? "All Buses (" + (total ?? rows.length) + ")"
              : choice}
          </button>
        ))}
        <p className="ml-auto">Showing {visible.length} entries</p>
      </div>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {[...columns, "Status", "Action"].map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr key={i}>
                {row.cells.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
                <td>
                  <span
                    className={
                      "badge " +
                      (/transit|active|blocked|pending/i.test(row.status)
                        ? "warn"
                        : "")
                    }
                  >
                    {row.status}
                  </span>
                </td>
                <td>{row.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <p className="py-5">
          No matching records. Try another search or select All.
        </p>
      )}
    </section>
  );
}
