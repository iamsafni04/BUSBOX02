// Vite configuration for the BusBox Conductor Portal (runs locally on port 3004).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3004,
  },
});
