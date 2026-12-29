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
} catch {
  console.log("Shared API health unavailable. Check VITE_API_BASE_URL and start the API.");
}
if (!connected || missing.length) process.exitCode = 1;
else console.log("Preflight passed. Authenticated end-to-end tests are still required.");
