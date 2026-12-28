// Vite configuration for the BusBox Bus Management Portal (runs locally on port 3005).
import { defineConfig } from "vite";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: "bus-local-depot",
    // Only the development server uses the private loopback database.
    configureServer(server) {
      if (server.config.env.VITE_BUS_LOCAL === "off" || server.config.server.port !== 3005) return;
      const localRequire = createRequire(import.meta.url);
      for (const file of ["./tests/local.cjs","./src/services/depotLogins.json"]) delete localRequire.cache[localRequire.resolve(file)];
      const api = localRequire("./tests/local.cjs");
      const folder = fileURLToPath(new URL("./node_modules/.bus-local-v3", import.meta.url));
      const ready = api.initialize(folder);
      ready.catch((error: Error)=>server.config.logger.error(error.message));
      api.mount(server,ready);
      server.httpServer?.once("close",()=>{void ready.then((db: {close:()=>Promise<void>})=>db.close());});
    }
  }],
  server: {
    port: 3005,
    strictPort: true,
    host: "localhost",
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.bus-local-v3/**"] },
  },
});
