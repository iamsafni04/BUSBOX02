// Local Node.js entry point for the shared BusBox Express API (port 4000).
import { app } from "./app.js";
import { env, isSupabaseConfigured } from "./config/env.js";

app.listen(env.port, () => {
  const mode = isSupabaseConfigured() ? "CONNECTED TO SUPABASE" : "UNCONFIGURED (add apps/api/.env)";
  console.info(`BusBox Shared API listening on http://localhost:${env.port} [${mode}]`);
});
