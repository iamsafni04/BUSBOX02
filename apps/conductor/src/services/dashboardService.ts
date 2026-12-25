// Maps the shared API's current assignment to the dashboard and stop schedule.
import type { AssignedTrip } from "./assignedTripService";

const base = import.meta.env.VITE_API_BASE_URL?.trim();
export const previewTrip = import.meta.env.DEV && !base;
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit",
});

/** Reject incomplete responses rather than showing invented figures. */
function text(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing assignment field");
  return value.trim();
}

/** Counts and LKR minor units must arrive as non-negative integers. */
function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("Invalid count");
  return value;
}

/** Display UTC timestamps in Sri Lanka time regardless of the device timezone. */
function time(value: unknown) {
  const stamp = text(value);
  if (!stamp.endsWith("Z")) throw new Error("Expected UTC timestamp");
  return clock.format(new Date(stamp));
}

/** The API supplies ordered stops and one assignment for the authenticated conductor. */
export function mapCurrentTrip(data: unknown, conductorId: string): AssignedTrip | null {
  if (!data || typeof data !== "object" || !("currentTrip" in data)) throw new Error("Invalid response");
  if (data.currentTrip === null) return null;
  const trip = data.currentTrip as Record<string, unknown>;
  if (trip.conductorId !== conductorId || !Array.isArray(trip.stops) || trip.stops.length < 2) {
    throw new Error("Invalid assignment");
  }
  const stops = trip.stops.map((stop): AssignedTrip["stops"][number] => {
    if (!["Origin hub", "Hub", "Transfer hub", "Roadside stop"].includes(stop.type)) {
      throw new Error("Invalid stop type");
    }
    return {
      name: text(stop.name), place: text(stop.place), type: stop.type,
      plannedTime: time(stop.plannedAt),
      actualTime: stop.departedAt == null ? undefined : time(stop.departedAt),
    };
  });
  const nextStopIndex = stops.findIndex(stop => !stop.actualTime);
  if (nextStopIndex < 0 || stops.slice(nextStopIndex).some(stop => stop.actualTime)) {
    throw new Error("Invalid active stop sequence");
  }
  const parcelCapacity = count(trip.parcelCapacity);
  const parcelsOnBoard = count(trip.parcelsOnBoard);
  const handoversAtNextHub = count(trip.handoversAtNextHub);
  if (!parcelCapacity || parcelsOnBoard > parcelCapacity || handoversAtNextHub > parcelsOnBoard) {
    throw new Error("Inconsistent capacity");
  }
  return {
    title: text(trip.title), busRegistration: text(trip.busRegistration),
    tripNumber: text(trip.tripNumber), status: text(trip.status),
    currentLocation: trip.currentLocation == null ? "" : text(trip.currentLocation),
    stops, nextStopIndex, nextStop: stops[nextStopIndex], previousStop: stops[nextStopIndex - 1],
    departedCount: nextStopIndex,
    route: stops.map(stop => ({ name: stop.place, label: stop.type === "Roadside stop" ? "road" : "high" })),
    parcelCapacity, parcelsOnBoard, handoversAtNextHub,
    parcelsDelivered: count(trip.parcelsDelivered),
    totalParcelValueLkr: count(trip.totalParcelValueMinor) / 100,
    parcelSpacesLeft: parcelCapacity - parcelsOnBoard,
  };
}

/** Send the user's token only to the configured API, never through redirects. */
export async function conductorRequest(token: string, path: string, signal: AbortSignal, body?: object, key?: string) {
  if (!base) throw new Error("Missing API URL");
  const url = new URL(base.replace(/\/+$/, "") + path, window.location.origin);
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("HTTPS required");
  }
  const response = await fetch(url, {
    method: body ? "POST" : "GET", body: JSON.stringify(body),
    headers: { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": "application/json" }),
      ...(key && { "Idempotency-Key": key }) },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]), cache: "no-store", redirect: "error",
  });
  if (response.status === 401 || response.status === 403) throw new Error("Access denied");
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

/** Read the signed-in conductor's current assignment. */
export async function loadCurrentTrip(token: string, conductorId: string, signal: AbortSignal) {
  return mapCurrentTrip(await conductorRequest(token, "/v1/me/trips?scope=current", signal), conductorId);
}
