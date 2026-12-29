// Live-only fleet state definitions with zero hardcoded fake buses, operators, or trips.
export interface BusRecord {
  plate: string;
  from: string;
  to: string;
  operator: string;
  start: string;
  end: string;
  status: string;
  location: string;
  number: string;
  slots: number;
  used: number;
  stops: string[];
  duration: number;
  depot: string;
  code: string;
  contact: string;
  weight: number;
  days: string;
  type: string;
  first: string;
  last: string;
  service: string;
}

export interface OperatorRecord {
  name: string;
  id: string;
  phone: string;
  nic: string;
  hub: string;
  active: boolean;
  email: string;
  origin: string;
}

export interface Trip {
  id: string;
  plate: string;
  name: string;
  from: string;
  to: string;
  start: string;
  end: string;
  date: string;
  status: string;
}

export const stops: string[] = [];
export const hubs: string[] = [];
export const buses: BusRecord[] = [];
export const operators: OperatorRecord[] = [];
export const trips: Trip[] = [];

// Return a clean empty draft bus record.
export function newBus(): BusRecord {
  return {
    plate: "",
    from: "",
    to: "",
    operator: "",
    start: "",
    end: "",
    status: "Pending",
    location: "Depot",
    number: "",
    slots: 25,
    used: 0,
    stops: [],
    duration: 0,
    depot: "",
    code: "",
    contact: "",
    weight: 150,
    days: "Daily",
    type: "Express",
    first: "",
    last: "",
    service: "Blocked",
  };
}

// Intervals touching only at the boundary are allowed.
export function conflict(draft: Trip) {
  return trips.find(
    (t) =>
      t.id !== draft.id &&
      t.date === draft.date &&
      t.status !== "Completed" &&
      (t.name === draft.name || t.plate === draft.plate) &&
      t.start < draft.end &&
      draft.start < t.end,
  );
}

// Recalculate an operator's availability whenever an assignment changes.
export function saveTrip(draft: Trip) {
  const existing = trips.find((t) => t.id === draft.id);
  const previous = existing?.name;
  if (existing) Object.assign(existing, draft);
  else trips.push({ ...draft, id: "T-" + (101 + trips.length) });
  for (const person of operators) {
    if (person.name === previous || person.name === draft.name)
      person.active = trips.some(
        (t) => t.name === person.name && t.status !== "Completed",
      );
  }
}

export const departures: Record<string, string[][]> = {};
export const incident: { replacement: string; options: string[][] } = {
  replacement: "",
  options: [],
};
export const profile = {
  name: "Bus Operator",
  email: "",
  phone: "",
  language: "English",
  zone: "Asia / Colombo",
};
export const job = {
  plate: "",
  task: "",
  due: "",
  workshop: "",
  status: "Scheduled",
  release: "",
};

// Display the operator's local schedule in 12-hour format.
export function time(value: string) {
  if (!value || !value.includes(":")) return value;
  const [h, m] = value.split(":");
  return (
    String(Number(h) % 12 || 12).padStart(2, "0") +
    ":" +
    m +
    (Number(h) >= 12 ? " PM" : " AM")
  );
}

export const arrivals: string[][] = [];
export const upcoming: string[][] = [];
