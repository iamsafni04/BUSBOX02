// Vite configuration for the BusBox Customer & Live Tracking Portal (runs locally on port 3002).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3002,
  },
});
