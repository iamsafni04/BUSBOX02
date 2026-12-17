// Vite configuration for the BusBox Hub Management Portal (runs locally on port 3003).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3003,
  },
});
