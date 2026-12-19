// Supplies the same assigned trip and schedule to both Conductor screens.
interface TripStop {
  place: string;
  name: string;
  type: "Origin hub" | "Hub" | "Transfer hub" | "Roadside stop";
  plannedTime: string;
  actualTime?: string;
}

interface RoutePoint {
  name: string;
  label: "high" | "low" | "road";
}

const stops: TripStop[] = [
  { place: "Colombo", name: "Colombo Central Hub", type: "Origin hub", plannedTime: "07:30 AM", actualTime: "07:30 AM" },
  { place: "Kurunegala", name: "Kurunegala", type: "Roadside stop", plannedTime: "09:20 AM", actualTime: "09:24 AM" },
  { place: "Dambulla", name: "Dambulla Hub", type: "Hub", plannedTime: "10:40 AM" },
  { place: "Polonnaruwa", name: "Polonnaruwa", type: "Roadside stop", plannedTime: "11:55 AM" },
  { place: "Batticaloa", name: "Batticaloa Transfer Hub", type: "Transfer hub", plannedTime: "02:15 PM" },
];

const route: RoutePoint[] = [
  { name: stops[0].place, label: "high" },
  { name: "Kadawatha", label: "low" },
  { name: "Yakkala", label: "road" },
  { name: "Nittambuwa", label: "road" },
  { name: "Warakapola", label: "road" },
  { name: "Ambepussa", label: "road" },
  { name: "Alawwa", label: "road" },
  { name: stops[1].place, label: "high" },
  { name: "Polgahawela", label: "road" },
  { name: "Ibbagamuwa", label: "road" },
  { name: "Melsiripura", label: "road" },
  { name: "Galewela", label: "road" },
  { name: stops[2].place, label: "high" },
  { name: "Inamaluwa", label: "road" },
  { name: "Habarana", label: "low" },
  { name: "Minneriya", label: "road" },
  { name: "Hingurakgoda", label: "road" },
  { name: stops[3].place, label: "high" },
  { name: "Manampitiya", label: "road" },
  { name: "Welikanda", label: "road" },
  { name: "Punani", label: "road" },
  { name: "Valaichchenai", label: "high" },
  { name: "Chenkalady", label: "road" },
  { name: "Eravur", label: "road" },
  { name: stops[4].place, label: "low" },
];

const assignment = {
  title: `${stops[0].place} → ${stops[stops.length - 1].place}`,
  busRegistration: "WP NC-4521",
  tripNumber: "BB-T204",
  currentLocation: "Galewela",
  status: "In Transit",
  stops,
  route,
  parcelsDelivered: 12,
  handoversAtNextHub: 2,
  parcelCapacity: 24,
};

/** Derives progress and capacity from the single demo assignment. */
export function getAssignedTrip(parcels: readonly { valueLkr: number }[], completedDeliveries = 0) {
  const nextStopIndex = assignment.stops.findIndex((stop) => !stop.actualTime);
  const parcelsOnBoard = parcels.length;

  return {
    ...assignment,
    nextStopIndex,
    nextStop: assignment.stops[nextStopIndex],
    previousStop: assignment.stops[nextStopIndex - 1],
    departedCount: assignment.stops.filter((stop) => stop.actualTime).length,
    parcelsOnBoard,
    parcelsDelivered: assignment.parcelsDelivered + completedDeliveries,
    totalParcelValueLkr: parcels.reduce((total, parcel) => total + parcel.valueLkr, 0),
    parcelSpacesLeft: Math.max(0, assignment.parcelCapacity - parcelsOnBoard),
  };
}

export type AssignedTrip = ReturnType<typeof getAssignedTrip>;
