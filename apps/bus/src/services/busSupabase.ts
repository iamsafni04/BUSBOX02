// Live Supabase client for the Bus Management Portal (apps/bus).
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Keep the public dashboard independent of operator authentication and staff data.
export const supabase =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseUrl || "") && supabaseKey?.startsWith("sb_publishable_")
    ? createClient(supabaseUrl!, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      })
    : null;

// Request counts only. Do not expose location history, staff IDs or private records.
export async function networkCounts() {
  if (!supabase) throw Error("Configure the BusBox project URL and publishable key.");
  const head = { count: "exact", head: true } as const;
  const results = await Promise.all([
    supabase.from("buses").select("id",head),
    supabase.from("trips").select("id",head).in("status",["SCHEDULED","ON_ROUTE","AT_HUB","BREAKDOWN"]),
    supabase.from("hubs").select("id",head),
    supabase.from("trip_assignments").select("id",head),
  ]);
  if (results.every(row=>row.error)) throw Error("The network totals are unavailable. Check the connection and project access.");
  return results.map(row=>row.error ? null : row.count);
}
