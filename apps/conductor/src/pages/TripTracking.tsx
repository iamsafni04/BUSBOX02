// Keep an explicit location-sharing control available across signed-in portal pages.
import { useEffect, useRef, useState } from "react";
import { Button } from "@busbox/ui";
import type { ConductorSession } from "../services/conductorAuth";
import { loadCurrentTrip } from "../services/dashboardService";
import { shareFix } from "../services/tripTracking";

/** Request GPS only after the conductor opts in. Never resume automatically. */
export function TripTracking({ session, dashboard }: { session: ConductorSession; dashboard: boolean }) {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const running = useRef<AbortController | null>(null);

  // A single cancellation stops the timer, requests and any late GPS callbacks.
  function stop(reason: string) {
    running.current?.abort();
    running.current = null;
    setActive(false);
    setMessage(reason);
  }

  useEffect(() => {
    const leave = () => { if (running.current) stop("Location sharing stopped."); };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      running.current?.abort();
      running.current = null;
    };
  }, [session]);

  /** Check the active assignment before accessing the device location. */
  async function start() {
    if (running.current) return;
    if (!navigator.geolocation || !window.isSecureContext) {
      setMessage("GPS requires a supported browser on HTTPS or localhost.");
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    running.current = controller;
    setActive(true);
    setMessage("Checking your trip…");
    try {
      const trip = await loadCurrentTrip(session.token, session.id, signal);
      if (signal.aborted) return;
      if (!trip || trip.status !== "ON_ROUTE") return stop("Sharing requires an assignment that is on route.");
      const number = trip.tripNumber;
      const assignment = { tripNumber: number, busRegistration: trip.busRegistration };
      setMessage(`Trip ${number} · Waiting for GPS permission and a position…`);
      let timer: number;
      signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });

      // Schedule the next fix only after acknowledgement, even on a slow connection.
      function sample() {
        if (signal.aborted) return;
        if (session.expiresAt <= Date.now()) return stop("Session expired. Sharing stopped.");
        navigator.geolocation.getCurrentPosition(async position => {
          if (signal.aborted) return;
          try {
            const result = await shareFix(session, assignment, position, signal);
            if (signal.aborted) return;
            if (result === "ended") return stop("Trip ended or bus assignment changed. Sharing stopped.");
            if (result === "stale") return stop("No recent GPS fix. Sharing stopped.");
            const time = new Date(position.timestamp).toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo" });
            setMessage(`Trip ${number} · Last shared ${time} · GPS accuracy ±${Math.round(position.coords.accuracy)} m`);
            timer = window.setTimeout(sample, 15000);
          } catch {
            if (!signal.aborted) stop("Location update not confirmed. Sharing stopped. Check the shared API.");
          }
        }, error => {
          if (!signal.aborted) stop(error.code === 1 ? "Location permission denied. Nothing further will be shared."
            : "GPS unavailable. Sharing stopped.");
        }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
      }
      sample();
    } catch {
      if (!signal.aborted) stop("Could not verify the trip. Location sharing is off.");
    }
  }

  if (!dashboard && !active && !message) return null;
  return <section className="trip-card dispatch-actions" aria-label="Bus location sharing">
    <div>
      <h2>Bus location</h2>
      <p className="trip-muted" role="status">{message || "Off. Share this device’s GPS with BusBox for customer tracking during your trip."}</p>
      {active && <p className="trip-muted">Keep this tab open. Sharing continues across portal pages until stopped.</p>}
    </div>
    {active ? <Button variant="outline" onClick={() => stop("Location sharing stopped.")}>Stop sharing</Button>
      : dashboard && <Button onClick={start}>Share bus location</Button>}
  </section>;
}
