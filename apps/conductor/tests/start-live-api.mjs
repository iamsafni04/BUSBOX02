// Launch the shared server with a private, terminal-only Supabase credential.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const env = loadEnv("development", process.cwd(), "VITE_SUPABASE_");
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (url !== "https://bocmvxbytzdolamghxug.supabase.co" || !key?.startsWith("sb_publishable_")) {
  throw new Error("Check the BusBox URL and publishable key in conductor .env.local.");
}

// Discard readline's terminal echo, including pasted text and editing sequences.
if (!process.stdin.isTTY) throw new Error("Run dev:api in an interactive Windows terminal.");
const input = createInterface({
  input: process.stdin, terminal: true, historySize: 0,
  output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
});
input.once("SIGINT", () => { input.close(); process.exit(130); });
let secret;
try {
  while (!secret) {
    console.log("Paste the new server key with Ctrl+Shift+V, then Enter (no characters shown). Ctrl+C cancels.");
    const value = (await input.question("")).trim().replace(/^(['"])(.*)\1$/, "$2");
    if (!value) console.error("Nothing received. Copy the key again and retry.");
    else if (value.startsWith("sb_publishable_")) console.error("That is a frontend key. Use the server secret instead.");
    else if (!/^sb_secret_[a-zA-Z0-9_-]+$/.test(value)) console.error("Paste only the key starting with sb_secret_, without a label or spaces.");
    else secret = value;
  }
} finally {
  input.close();
}
const server = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
  cwd: fileURLToPath(new URL("../../api/", import.meta.url)),
  stdio: "inherit",
  env: { ...process.env, PORT: "4000", SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key, SUPABASE_SERVICE_ROLE_KEY: secret },
});
// Windows terminals may send Ctrl+C to the launcher without stopping the API.
process.once("SIGINT", () => server.kill());
process.once("SIGTERM", () => server.kill());
server.on("exit", code => { process.exitCode = code ?? 1; });
