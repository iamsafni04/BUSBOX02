// Loads and validates server environment variables for the shared BusBox Express API.
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Load apps/api/.env first, then fall back to repository root .env if present.
dotenv.config({ path: path.resolve(currentDir, "../../.env") });
dotenv.config({ path: path.resolve(currentDir, "../../../../.env") });

export const env = {
  port: Number(process.env.PORT || 4000),
  corsOrigins: (
    process.env.CORS_ORIGINS ||
    "http://localhost:3001,http://localhost:3002,http://localhost:3003,http://localhost:3004,http://localhost:3005"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  supabaseUrl: (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim(),
  supabasePublishableKey: (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ""
  ).trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
  qrSigningSecret: (
    process.env.QR_SIGNING_SECRET || "busbox-dev-qr-secret-change-in-production"
  ).trim(),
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
