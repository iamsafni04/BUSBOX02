// Shared Express application for BusBox API (used by both Node.js local server and Cloudflare Workers runtime).
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { env, isSupabaseConfigured } from "./config/env.js";
import { getSupabaseAdmin } from "./core/supabase.js";
import {
  API_CONTRACT_VERSION,
  BACKEND_MODULE_OWNERSHIP,
  PUBLISHED_ENDPOINTS,
  SHARED_TEST_IDS,
} from "./contracts/apiContracts.js";
import { adminRouter } from "./modules/admin/adminRoutes.js";
import { conductorRouter } from "./modules/conductor/conductorRoutes.js";
import { createModulePlaceholder, sharedRouter } from "./modules/sharedRoutes.js";

export const app = express();

/** Checks whether an incoming browser origin belongs to a BusBox local or Cloudflare deployment. */
function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  if (env.corsOrigins.includes(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)?busbox[a-z0-9-]*\.pages\.dev$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.morasparkb\.workers\.dev$/i.test(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)?busbox\.lk$/i.test(origin)) return true;
  return false;
}

// Allow all 5 local and deployed BusBox portals to call the shared API cleanly.
app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) callback(null, true);
      else callback(new Error("Origin not allowed by BusBox CORS policy"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

// --- Root Status Endpoint ---
app.get("/", (_req: Request, res: Response) => {
  res.json({
    service: "busbox-shared-api",
    version: API_CONTRACT_VERSION,
    status: "ok",
    health: "/api/v1/health",
    contracts: "/api/v1/contracts",
  });
});

// --- Health Check (Verifies API + Shared Supabase PostgreSQL Connectivity) ---
app.get("/api/v1/health", async (_req: Request, res: Response) => {
  const configured = isSupabaseConfigured();
  let databaseStatus: "connected" | "not_configured" | "error" = configured ? "connected" : "not_configured";
  let hubCount: number | null = null;
  let dbError: string | undefined;

  if (configured) {
    try {
      const db = getSupabaseAdmin();
      const { count, error } = await db
        .from("hubs")
        .select("id", { count: "exact", head: true });
      if (error) {
        databaseStatus = "error";
        dbError = error.message;
      } else {
        hubCount = count ?? 0;
      }
    } catch (err) {
      databaseStatus = "error";
      dbError = err instanceof Error ? err.message : "Database ping failed";
    }
  }

  res.json({
    service: "busbox-shared-api",
    version: API_CONTRACT_VERSION,
    status: "ok",
    supabaseConfigured: configured,
    databaseStatus,
    hubCount,
    dbError,
    timestamp: new Date().toISOString(),
  });
});

// --- Published API Contracts & Team Module Ownership ---
app.get("/api/v1/contracts", (_req: Request, res: Response) => {
  res.json({
    version: API_CONTRACT_VERSION,
    sharedTestIds: SHARED_TEST_IDS,
    moduleOwnership: BACKEND_MODULE_OWNERSHIP,
    endpoints: PUBLISHED_ENDPOINTS,
  });
});

// --- Mounted Modular Routers (One Shared API Serving All 5 Portals) ---
app.use("/api/v1/shared", sharedRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1", conductorRouter);
app.use("/api/v1/fleet", createModulePlaceholder("fleet", "Atheef", "/api/v1/fleet"));
app.use("/api/v1/customer", createModulePlaceholder("customer", "Mariyam / Zuha", "/api/v1/customer"));
app.use("/api/v1/hub", createModulePlaceholder("hub", "Amna", "/api/v1/hub"));
app.use("/api/v1/conductor", createModulePlaceholder("conductor", "Hamsa / Hamza", "/api/v1/conductor"));

// --- Global Error Handler ---
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    error: "INTERNAL_SERVER_ERROR",
    message: err instanceof Error ? err.message : "Unexpected server error",
  });
});
