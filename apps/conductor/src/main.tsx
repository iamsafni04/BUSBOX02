// Entry point that mounts the BusBox Conductor Portal React application.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { checkSupabaseConnection } from "./services/supabaseService";

// Check local configuration once without blocking the demo when offline.
if (import.meta.env.DEV) {
  void checkSupabaseConnection().catch(() => console.warn("Could not verify Supabase Auth connectivity."));
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
