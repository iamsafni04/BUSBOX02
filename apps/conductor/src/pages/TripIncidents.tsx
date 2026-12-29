// Let conductors report bus faults and parcel problems against their actual assigned trip.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, StatusBadge } from "@busbox/ui";
import type { ConductorSession } from "../services/conductorAuth";
import { breakdownIssues } from "../services/conductorSupportService";
import { loadCurrentTrip } from "../services/dashboardService";
import { loadOnboard } from "../services/onboardManifest";
import { loadIncidents, parcelIssues, submitIncident, type Incident, type IncidentDraft } from "../services/incidentService";
import "./SupportPages.css";

/** Keep breakdown reporting available even when the inventory or report history fails. */
export function TripIncidents({ session }: { session: ConductorSession }) {
  const [trip, setTrip] = useState<Awaited<ReturnType<typeof loadCurrentTrip>> | "error">();
  const [inventory, setInventory] = useState<Awaited<ReturnType<typeof loadOnboard>>>();
  const [reports, setReports] = useState<Incident[] | null>();
  const [revision, setRevision] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [parcel, setParcel] = useState(false);
  const [location, setLocation] = useState("");
  const [pinning, setPinning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Incident>();
  const pending = useRef<AbortController | null>(null);
  const last = useRef<{ body: string; key: string } | null>(null);
  const previousTrip = useRef<string | undefined>(undefined);

  // Refresh the assignment first so history and parcel selections cannot cross trips.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setRefreshing(true);
    loadCurrentTrip(session.token, session.id, signal).then(current => {
      if (signal.aborted) return;
      if (previousTrip.current !== current?.tripNumber) {
        setLocation(""); setReceipt(undefined); setError(""); setParcel(false);
        setInventory(undefined); setReports(undefined);
        last.current = null;
        previousTrip.current = current?.tripNumber;
      }
      setTrip(current);
      if (!current) { setRefreshing(false); return; }
      return Promise.all([
        loadOnboard(session, signal).catch(() => null),
        loadIncidents(session, current.tripNumber, signal).catch(() => null),
      ]).then(([manifest, history]) => {
        if (signal.aborted) return;
        setInventory(manifest);
        setReports(history);
        setRefreshing(false);
      });
    }).catch(() => {
      if (signal.aborted) return;
      setTrip(old => old || "error");
      setError("Trip refresh failed. Check your connection and refresh again.");
      setRefreshing(false);
    });
    return () => { controller.abort(); pending.current?.abort(); };
  }, [session, revision]);

  /** Pin once on request; manual location entry never requires GPS permission. */
  function pin() {
    setPinning(true);
    setError("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`);
      setPinning(false);
    }, () => {
      setError("Could not pin GPS. Enter a nearby stop or landmark instead.");
      setPinning(false);
    }, { timeout: 8000, maximumAge: 0 });
  }

  /** Keep the draft on failure and avoid duplicate reports on double clicks. */
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trip || trip === "error" || pending.current || pinning || refreshing) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const issue = String(fields.get("issue") ?? "");
    const details = String(fields.get("details") ?? "").trim();
    const reference = String(fields.get("reference") ?? "");
    setReceipt(undefined);
    if (!location.trim() || !issue || (issue === "Other" && !details)) {
      setError("Enter the location and describe the issue if you selected Other.");
      return;
    }
    if (parcel && !inventory?.parcels.some(item => item.reference === reference)) {
      setError("Select a parcel from the onboard list.");
      return;
    }
    const draft: IncidentDraft = { tripNumber: trip.tripNumber, kind: parcel ? "PARCEL" : "BREAKDOWN",
      issue, details, location: location.trim(), ...(parcel && { reference, tripId: inventory?.tripId }) };
    const body = JSON.stringify(draft);
    if (last.current?.body !== body) last.current = { body, key: crypto.randomUUID() };
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const report = await submitIncident(session, draft, last.current.key, controller.signal);
      if (controller.signal.aborted) return;
      setReceipt(report);
      setReports(old => old ? [report, ...old.filter(item => item.id !== report.id)] : old);
      last.current = null;
      form.reset();
      setLocation("");
    } catch {
      setError("Report not confirmed. Check with dispatch before retrying. Your draft is still here.");
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }

  const refresh = <Button variant="outline" disabled={busy || pinning || refreshing} onClick={() => {
    setError(""); setRevision(n => n + 1);
  }}>{refreshing ? "Refreshing…" : "Refresh trip"}</Button>;
  if (trip === undefined) return <p role="status">Checking your assigned trip…</p>;
  if (!trip || trip === "error") return <section className="trip-card support-card">
    <p role="status">{trip === null ? "No current trip assigned." : "Could not verify your trip. Check the shared API."}</p>{refresh}
  </section>;
  return <div className="support-page">
    <form key={trip.tripNumber} className="trip-card support-card" onSubmit={save}>
      <div><h2>Report an incident</h2><p className="trip-muted">Trip {trip.tripNumber} · Bus {trip.busRegistration} · {trip.title}</p></div>
      <div className="support-field">
        <label htmlFor="incident-kind">Report type</label>
        <select id="incident-kind" value={parcel ? "parcel" : "bus"} disabled={busy} onChange={e => {
          setParcel(e.target.value === "parcel"); setError(""); setReceipt(undefined);
        }}>
          <option value="bus">Bus breakdown</option><option value="parcel">Parcel exception</option>
        </select>
      </div>
      {parcel && <div className="support-field">
        <label htmlFor="incident-reference">Onboard parcel</label>
        <select id="incident-reference" name="reference" required disabled={busy || !inventory?.parcels.length}>
          <option value="">Select a parcel</option>
          {inventory?.parcels.map(p => <option key={p.reference} value={p.reference}>{p.reference} · {p.dropLocation}</option>)}
        </select>
        {!inventory?.parcels.length && <p role="status">{inventory === undefined ? "Loading inventory…" :
          inventory === null ? "Inventory unavailable. Refresh the trip." : "No onboard parcels."}</p>}
      </div>}
      <div className="support-field">
        <label htmlFor="incident-issue">Issue</label>
        <select key={String(parcel)} id="incident-issue" name="issue" disabled={busy} required>
          <option value="">Select an issue</option>
          {(parcel ? parcelIssues : breakdownIssues).map(issue => <option key={issue}>{issue}</option>)}
        </select>
      </div>
      <div className="support-field">
        <label htmlFor="incident-location">Location</label>
        <div className="support-input-row">
          <input id="incident-location" placeholder="Stop, road or nearby landmark" required maxLength={200}
            value={location} onChange={e => setLocation(e.target.value)} disabled={busy || pinning} />
          {navigator.geolocation && <Button type="button" variant="outline" disabled={busy || pinning} onClick={pin}>
            {pinning ? "Locating…" : "Pin GPS location"}</Button>}
        </div>
      </div>
      <div className="support-field">
        <label htmlFor="incident-details">Details (required for Other)</label>
        <textarea id="incident-details" name="details" maxLength={500} disabled={busy} />
      </div>
      {error && <p role="alert" className="support-error">{error}</p>}
      {receipt && <p role="status">Report confirmed: {receipt.id} · {receipt.issue}</p>}
      <div><Button type="submit" disabled={busy || pinning || refreshing || (parcel && !inventory?.parcels.length)}>
        {busy ? "Submitting…" : "Submit report"}</Button></div>
    </form>
    <section className="trip-card support-card">
      <div className="trip-card-heading"><h2>Trip reports</h2>{refresh}</div>
      {!reports?.length && <p className="trip-muted">{reports === undefined ? "Loading reports…" :
        reports === null ? "Report history unavailable." : "No reports for this trip."}</p>}
      {reports?.map(report => <div key={report.id} className="trip-card-heading">
        <div><strong>{report.reference ?? "Bus"} · {report.issue}</strong>
          <p>{report.location}</p><p className="trip-muted">{report.id} · {new Date(report.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}</p></div>
        <StatusBadge tone={report.resolvedAt ? "green" : "red"} label={report.resolvedAt ? "Resolved" : "Open"} />
      </div>)}
    </section>
  </div>;
}
