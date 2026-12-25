// Connects the conductor preview to Supabase Auth without using server credentials.
/// <reference types="vite/client" />

/** Skip unconfigured previews and reject privileged keys before sending a request. */
export async function checkSupabaseConnection() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return;
  if (!url || !key?.startsWith("sb_publishable_")) {
    throw new Error("Check the Supabase URL and publishable key.");
  }

  // The health endpoint verifies connectivity without reading any user or parcel records.
  const response = await fetch(new URL("/auth/v1/health", url), {
    headers: { apikey: key },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || (await response.json()).name !== "GoTrue") {
    throw new Error("Supabase Auth health check failed.");
  }
  console.info("Supabase Auth connection verified.");
}
