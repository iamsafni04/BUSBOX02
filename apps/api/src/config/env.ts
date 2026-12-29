// Loads and validates server environment variables for the shared BusBox Express API (Node.js + Cloudflare Workers).
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Load local .env files when running on Node.js; safely skipped in Cloudflare Workers runtime.
try {
  if (typeof import.meta.url === "string" && import.meta.url.startsWith("file://")) {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    dotenv.config({ path: path.resolve(currentDir, "../../.env") });
    dotenv.config({ path: path.resolve(currentDir, "../../../../.env") });
  }
} catch {
  // Ignore filesystem dotenv lookup in edge runtimes where env vars come from Worker secrets.
}

const DEFAULT_CORS_ORIGINS = [
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3003",
  "http://localhost:3004",
  "http://localhost:3005",
  "https://busbox-admin.pages.dev",
  "https://busbox-customer.pages.dev",
  "https://busbox-hub.pages.dev",
  "https://busbox-conductor.pages.dev",
  "https://busbox-bus.pages.dev",
  "https://busbox02.pages.dev",
];

/** Dynamic environment getters so both local .env and Cloudflare Worker secrets resolve at request time. */
export const env = {
  get port(): number {
    return Number(process.env.PORT || 4000);
  },
  get corsOrigins(): string[] {
    const configured = (process.env.CORS_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);
    return configured.length ? [...new Set([...DEFAULT_CORS_ORIGINS, ...configured])] : DEFAULT_CORS_ORIGINS;
  },
  get supabaseUrl(): string {
    return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  },
  get supabasePublishableKey(): string {
    return (
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ""
    ).trim();
  },
  get supabaseServiceRoleKey(): string {
    return (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  },
  get qrSigningSecret(): string {
    return (process.env.QR_SIGNING_SECRET || "busbox-dev-qr-secret-change-in-production").trim();
  },
};

/** Returns true when real Supabase credentials are configured in the server environment. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    env.supabaseUrl &&
      env.supabaseServiceRoleKey &&
      !env.supabaseUrl.includes("YOUR_PROJECT_REF") &&
      !env.supabaseServiceRoleKey.includes("YOUR_SERVICE_ROLE")
  );
}
