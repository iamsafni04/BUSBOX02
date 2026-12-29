// Start missing local portals without rewriting teammates' environment files.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadEnv } from "vite";

const require = createRequire(import.meta.url);
const env = loadEnv("development", process.cwd(), "VITE_SUPABASE_");
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const url = env.VITE_SUPABASE_URL;
const apps = { admin: 3001, customer: 3002, hub: 3003, conductor: 3004, bus: 3005, api: 4000 };
for (const [name, port] of Object.entries(apps)) {
  const cwd = fileURLToPath(new URL("../../" + name + "/", import.meta.url));
  const running = await fetch("http://localhost:" + port + (name === "api" ? "/api/v1/health" : "/"),
    { signal: AbortSignal.timeout(2000), redirect: "manual" }).catch(() => null);
  if (running) {
    console.log(name, port, "already listening; left unchanged");
    continue;
  }
  const childEnv = { ...process.env };
  if (name === "customer" || name === "hub") {
    const own = loadEnv("development", cwd, "VITE_SUPABASE_");
    const variable = name === "customer" ? "VITE_SUPABASE_ANON_KEY" : "VITE_SUPABASE_PUBLISHABLE_KEY";
    // Never mix two different projects or supply server credentials to a browser app.
    if (!own.VITE_SUPABASE_URL && !own[variable] && url?.startsWith("https://") && key?.startsWith("sb_publishable_")) {
      childEnv.VITE_SUPABASE_URL = url;
      childEnv[variable] = key;
    }
  }
  if (name === "bus") {
    try { require.resolve("@electric-sql/pglite", { paths: [cwd] }); }
    catch {
      console.error("Bus practice database missing. Run npm install --no-save @electric-sql/pglite@0.6.4 from the repository root.");
      process.exitCode = 1;
      continue;
    }
  }
  const args = name === "api" ? [require.resolve("tsx/cli"), "watch", "src/index.ts"]
    : [join(dirname(require.resolve("vite/package.json")), "bin", "vite.js"), "--port", String(port), "--strictPort"];
  const child = spawn(process.execPath, args, { cwd, env: childEnv, stdio: "inherit", windowsHide: true });
  child.on("exit", code => { if (code) { console.error(name, "stopped:", code); process.exitCode = 1; } });
}
