// Keep all sample records and changes in memory until a backend is available.
import { DEMO_HUBS, DEMO_LIVE_BUSES } from "@busbox/database";

export const stops = [
  "Kadawatha",
  "Yakkala",
  "Nittambuwa",
  "Warakapola",
  "Ambepussa",
  "Alawwa",
  "Polgahawela",
  "Kurunegala",
  "Ibbagamuwa",
  "Melsiripura",
  "Galewela",
  "Dambulla",
  "Inamaluwa",
  "Habarana",
  "Minneriya",
  "Hingurakgoda",
  "Polonnaruwa",
  "Manampitiya",
  "Welikanda",
  "Punani",
  "Valaichchenai",
  "Chenkalady",
  "Eravur",
];
export const hubs = DEMO_HUBS.map((hub) => hub.city);
const examples = [
  [
    "WP-ND-4521",
    "Colombo",
    "Batticaloa",
    "EastLine Express",
    "08:30",
    "15:30",
    "In Transit",
    "Polonnaruwa",
  ],
  [
    "NP-GA-2104",
    "Batticaloa",
    "Jaffna",
    "NorthStar Travels",
    "14:15",
    "22:45",
    "Scheduled",
    "Near Kilinochchi",
  ],
  [
    "WP-NA-8832",
    "Moratuwa",
    "Colombo",
    "City Link",
    "06:45",
    "07:30",
    "In Transit",
    "Dehiwala",
  ],
  [
    "CP-KB-5190",
    "Colombo",
    "Kandy",
    "Hill Country",
    "10:00",
    "13:30",
    "Approved",
    "Kegalle",
  ],
  [
    "SP-NC-7741",
    "Colombo",
    "Matara",
    "Southern Line",
    "16:00",
    "20:00",
    "Pending",
    "Galle",
  ],
];

// Match shared telemetry to the local schedule by registration plate.
export const buses = examples.map(
  ([plate, from, to, operator, start, end, status, location], i) => {
    const live = DEMO_LIVE_BUSES.find((bus) => bus.plateNumber === plate);
    return {
      plate,
      from,
      to,
      operator,
      start,
      end,
      status,
      location,
      number: i ? "R-0" + (i + 1) : "48",
      slots: [30, 25, 20, 30, 25][i],
      used: live?.parcelCount ?? [24, 18, 12, 20, 0][i],
      stops: stops.slice(0, [8, 12, 5, 9, 6][i]),
      duration: [420, 510, 45, 210, 240][i],
      depot: from + " Central",
      code: DEMO_HUBS.find((h) => h.city === from)?.code ?? "DEP-01",
      contact: "0771234567",
      weight: 150,
      days: "Daily",
      type: "Express",
      first: "2026-12-15",
      last: "2026-12-31",
      service: i === 1 ? "Available" : i === 4 ? "Blocked" : status,
    };
  },
);
export type BusRecord = (typeof buses)[number];

// Return a separate draft so cancellation cannot change the selected bus.
export function newBus(): BusRecord {
  return {
    ...buses[0],
    plate: "",
    number: "",
    from: "",
    to: "",
    stops: [],
    used: 0,
    status: "Pending",
    service: "Blocked",
    location: "Depot",
    contact: "",
    code: "",
    depot: "",
  };
}

export const operators = [
  "S. Kumar",
  "A. Perera",
  "M. Nazeer",
  "N. Silva",
  "R. Prasad",
  "F. Rizwan",
  "K. Fernando",
  "D. Rajan",
].map((name, i) => ({
  name,
  id: "CON-0" + (24 + i),
  phone: "077 XXX " + (1201 + i),
  nic: 1990 + i + " XXXX 011" + (i + 1),
  hub: [
    "Batticaloa",
    "Dambulla",
    "Colombo",
    "Kadawatha",
    "Jaffna",
    "Kalutara",
    "Galle",
    "Habarana",
  ][i],
  active: i % 2 === 1,
  email: "",
  origin: [
    "Colombo",
    "Colombo",
    "Galle",
    "Colombo",
    "Kandy",
    "Colombo",
    "Colombo",
    "Batticaloa",
  ][i],
}));

export const trips = buses.map((bus, i) => ({
  id: "T-" + (101 + i),
  plate: bus.plate,
  name: ["A. Perera", "S. Kumar", "N. Silva", "F. Rizwan", ""][i],
  from: bus.from,
  to: bus.to,
  start: bus.start,
  end: bus.end,
  date: "2026-12-15",
  status: ["In Transit", "Assigned", "In Transit", "Assigned", "Pending"][i],
}));
export type Trip = (typeof trips)[number];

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

export const departures: Record<string, string[][]> = {
  Batticaloa: [
    ["Jaffna", "NP-GA-2104", "14:15"],
    ["Trincomalee", "EP-NA-2710", "16:30"],
  ],
  Colombo: [
    ["Jaffna", "WP-ND-7320", "11:40"],
    ["Kandy", "WP-NE-1082", "13:00"],
  ],
  Jaffna: [
    ["Vavuniya", "NP-KB-3096", "12:45"],
    ["Colombo", "NP-ND-2386", "15:30"],
  ],
  Galle: [
    ["Matara", "SP-NC-7741", "11:30"],
    ["Colombo", "SP-NE-3842", "14:00"],
  ],
};

export const incident = {
  replacement: "",
  options: [
    ["CP-NC-6432", "10:45"],
    ["NC-NA-8706", "11:15"],
  ],
};
export const profile = {
  name: "Mohamed Atheef",
  email: "atheef@busbox.lk",
  phone: "+94 77 123 4567",
  language: "English",
  zone: "Asia / Colombo",
};
export const job = {
  plate: buses[1].plate,
  task: "Oil and filter change",
  due: "2026-12-16",
  workshop: "Fleet workshop",
  status: "Scheduled",
  release: "After inspection and approval",
};

// Display the operator's local schedule in 12-hour format.
export function time(value: string) {
  const [h, m] = value.split(":");
  return (
    String(Number(h) % 12 || 12).padStart(2, "0") +
    ":" +
    m +
    (Number(h) >= 12 ? " PM" : " AM")
  );
}

export const arrivals = [
  ["SP-NC-7741", "Colombo", "Galle", "10:26"],
  ["NP-KB-3096", "Kandy", "Jaffna", "10:18"],
  ["WP-LB-2109", "Matara", "Colombo", "10:05"],
  ["CP-NA-1462", "Colombo", "Kandy", "09:58"],
  ["EP-NB-8261", "Dambulla", "Batticaloa", "09:45"],
  ["WP-ND-7320", "Galle", "Moratuwa", "09:38"],
];
export const upcoming = [
  ["WP-NE-1082", "Colombo → Kandy", "10:40"],
  ["NC-GD-5810", "Dambulla → Jaffna", "10:55"],
  ["EP-NC-6254", "Batticaloa → Colombo", "11:10"],
];
