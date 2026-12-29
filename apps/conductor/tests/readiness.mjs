// Read-only preflight: compare local route declarations and check the configured API health.
import { readFile } from "node:fs/promises";
import { loadEnv } from "vite";

const env = loadEnv("development", process.cwd(), "VITE_");
const routes = await readFile(new URL("../../api/src/modules/conductor/conductorRoutes.ts", import.meta.url), "utf8");
const registered = new Set(Array.from(routes.matchAll(/conductorRouter\.(get|post)\(\s*["']([^"']+)["']/g),
  ([, method, path]) => method.toUpperCase() + " " + path));
const required = [
  "GET /me/trips", "POST /me/pickups/lookup", "POST /handling-events",
  "GET /me/trips/current/hub-receive", "GET /me/trips/current/onboard",
  "POST /me/deliveries/lookup", "POST /me/deliveries/confirm",
  "GET /me/trips/current/hub-dispatch", "GET /me/trips/current/delivered",
  "POST /me/trips/current/location", "GET /me/trips/current/incidents",
  "POST /me/trips/current/incidents", "GET /me/revenue", "GET /me/support", "POST /me/support",
];
const missing = required.filter(route => !registered.has(route));
console.log("Shared conductor route declarations:", required.length - missing.length, "of", required.length);
for (const route of missing) console.log("Missing:", route);

// Never print server error details, credentials or returned records.
let connected = false;
try {
  if (!env.VITE_API_BASE_URL?.trim()) throw new Error();
  const url = new URL(env.VITE_API_BASE_URL.trim().replace(/\/+$/, "").replace(/\/v1$/, "") + "/v1/health", "http://localhost:3004");
  if (url.username || url.password || (url.protocol !== "https:" && !["localhost","127.0.0.1"].includes(url.hostname))) throw new Error();
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) });
  const health = await response.json();
  if (!response.ok || health.service !== "busbox-shared-api") throw new Error();
  connected = health.supabaseConfigured === true && health.databaseStatus === "connected";
  console.log("Database:", connected ? "connected" : health.databaseStatus === "not_configured" ? "not configured" : "unavailable");
  if (health.databaseStatus === "not_configured") {
    console.log("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the API server environment and restart the API. Never use VITE_ for secrets.");
  }
  // Only forward a short-lived conductor session to the local API, never to redirects.
  if (connected && process.env.CONDUCTOR_ACCESS_TOKEN) {
    if (url.origin !== "http://localhost:4000" && url.origin !== "http://127.0.0.1:4000") {
      throw new Error("Local API required");
    }
    await checkAssignment(url, process.env.CONDUCTOR_ACCESS_TOKEN);
  }
} catch {
  if (connected) console.log("Authenticated read failed. Check the local API, conductor session and assignment.");
  else console.log("Shared API health unavailable. Check VITE_API_BASE_URL and start the API.");
  process.exitCode = 1;
}
if (!connected || missing.length) process.exitCode = 1;
else if (!process.exitCode) console.log("Preflight passed. End-to-end tests are still required.");

// Compare the signed-in user's assignment with both manifests without logging personal data.
async function checkAssignment(healthUrl, token) {
  async function read(path) {
    const result = await fetch(new URL("me/trips" + path, healthUrl), {
      headers: { Authorization: "Bearer " + token },
      redirect: "error", signal: AbortSignal.timeout(10000),
    });
    console.log("GET /me/trips" + path, result.status);
    if (!result.ok) throw new Error();
    return result.json();
  }
  const { currentTrip } = await read("");
  if (!currentTrip?.conductorId || !currentTrip.stops?.length || !Array.isArray(currentTrip.stops)) {
    console.log("No active assignment with stops available.");
    throw new Error();
  }
  console.log("Assigned stops:", currentTrip.stops.length);
  let tripId;
  for (const name of ["onboard", "hub-receive", "hub-dispatch"]) {
    const { manifest } = await read("/current/" + name);
    if (!manifest?.tripId || manifest.conductorId !== currentTrip.conductorId ||
        (tripId && manifest.tripId !== tripId) || !Array.isArray(manifest.parcels)) throw new Error();
    tripId = manifest.tripId;
    console.log(name, "parcel count:", manifest.parcels.length);
  }
}
