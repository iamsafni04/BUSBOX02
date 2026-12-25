// Shared read endpoints and approved backend module mount points for all 5 BusBox portals.
import { Router, type Request, type Response } from "express";
import { getSupabaseAdmin } from "../core/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { DEMO_HUBS } from "@busbox/database";

export const sharedRouter = Router();

/** Shared list of Sri Lankan BusBox hubs consumed across all 5 portals. */
sharedRouter.get("/hubs", async (_req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.json({ source: "seed", hubs: DEMO_HUBS });
    return;
  }
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("hubs").select("*").order("code");
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ source: "supabase", hubs: data ?? [] });
});

/** Shared active pricing rule used by Customer booking quotes and Admin tariff preview. */
sharedRouter.get("/pricing", async (_req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.json({
      source: "seed",
      pricing: {
        baseFareLkr: 450,
        ratePerKgLkr: 140,
        transferHubFeeLkr: 180,
        roadsidePickupFeeLkr: 120,
        codCommissionPercent: 2.5,
        conductorSharePercent: 18,
      },
    });
    return;
  }
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("pricing_rules")
    .select("*")
    .eq("active", true)
    .maybeSingle();
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ source: "supabase", pricing: data });
});

/** Helper creating clean modular placeholders for teammates' backend modules. */
export function createModulePlaceholder(moduleName: string, owner: string, basePath: string) {
  const router = Router();
  router.get("/status", (_req: Request, res: Response) => {
    res.json({
      module: moduleName,
      owner,
      basePath,
      supabaseConfigured: isSupabaseConfigured(),
      status: "READY_FOR_MODULE_ENDPOINTS",
    });
  });
  return router;
}
