// Shows the assigned bus inventory, remaining capacity, and declared parcel values.
import { useEffect, useState } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ConductorSession } from "../services/conductorAuth";
import { loadOnboard } from "../services/onboardManifest";
import { previewTrip } from "../services/dashboardService";
import type { AssignedTrip } from "../services/assignedTripService";
import type { OnboardParcel } from "../services/onboardParcelService";
import "./OnboardPages.css";

interface OnboardPageProps {
  trip: Pick<AssignedTrip, "parcelCapacity" | "parcelsOnBoard" | "parcelSpacesLeft" | "totalParcelValueLkr">;
  parcels: OnboardParcel[];
}

const receivedTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});

const valueFormat = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Never display the preview inventory when a live request fails. */
export function CurrentOnboard({ session, values = false }: { session: ConductorSession; values?: boolean }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadOnboard>> | "loading" | "error">("loading");
  // Ignore responses for an earlier request or a signed-out user.
  useEffect(() => {
    const controller = new AbortController();
    loadOnboard(session, controller.signal).then(
      data => { if (!controller.signal.aborted) setResult(data); },
      () => { if (!controller.signal.aborted) setResult("error"); },
    );
    return () => controller.abort();
  }, [session, revision]);

  if (result === "loading") return <p role="status">Loading onboard parcels…</p>;
  const Page = values ? OnboardParcelValuePage : OnboardParcelsPage;
  return <>
    <div className="trip-card trip-card-heading">
      {result === "error" ? <p role="alert">Could not verify onboard parcels. Check your connection and trip access.</p>
        : <p role="status">{result ? "Current trip inventory" : "No trip assigned."}</p>}
      <Button variant="outline" onClick={() => { setResult("loading"); setRevision(n => n + 1); }}>
        {result === "error" ? "Retry" : "Refresh"}
      </Button>
    </div>
    {result && result !== "error" && <Page {...result} />}
  </>;
}

/** Keep the selected destination when switching between custody and value views. */
function useDestination(parcels: OnboardParcel[]) {
  const [params, setParams] = useSearchParams();
  const stops = [...new Set(parcels.map(p => p.dropLocation))].sort();
  const requested = params.get("stop") ?? "";
  const stop = stops.includes(requested) ? requested : "";
  const rows = stop ? parcels.filter(p => p.dropLocation === stop) : parcels;
  const search = stop ? "?" + new URLSearchParams({ stop }) : "";
  const filter = <label className="onboard-filter">Destination
    <select value={stop} onChange={event => setParams(event.target.value ? { stop: event.target.value } : {}, { replace: true })}>
      <option value="">All destinations</option>
      {stops.map(place => <option key={place}>{place}</option>)}
    </select>
    <span aria-live="polite">{rows.length} of {parcels.length} parcels</span>
  </label>;
  return { rows, filter, search, stop };
}

/** Shows the bus capacity and every parcel currently held on board. */
export function OnboardParcelsPage({ trip, parcels }: OnboardPageProps) {
  const navigate = useNavigate();
  const busIsFull = trip.parcelSpacesLeft === 0;
  const { rows, filter, search } = useDestination(parcels);

  return (
    <div className="onboard-page">
      <BackIconButton className="onboard-mobile-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <section className="trip-card onboard-capacity" aria-labelledby="onboard-details">
        <div className="trip-card-heading">
          <div>
            <h2 id="onboard-details">Onboard parcel details</h2>
            <p className="trip-muted">Onboard load &amp; free slots</p>
          </div>
          <Link className="onboard-value-link" to={"/onboard/value" + search}>{previewTrip ? "View parcel value" : "View order charges"}</Link>
        </div>
        <div className="trip-card-heading">
          <StatusBadge label={busIsFull ? "Fully loaded" : "Not fully loaded"} tone="red" />
          <p className="trip-muted">{trip.parcelsOnBoard} of {trip.parcelCapacity} spaces used</p>
        </div>
        <progress className="onboard-progress" aria-label="Bus capacity used" max={trip.parcelCapacity} value={trip.parcelsOnBoard} />
        <dl className="onboard-capacity-stats">
          <div><dt>Parcels on board</dt><dd>{trip.parcelsOnBoard}</dd></div>
          <div><dt>Bus capacity</dt><dd>{trip.parcelCapacity}</dd></div>
          <div><dt>Spaces remaining</dt><dd>{trip.parcelSpacesLeft}</dd></div>
        </dl>
      </section>

      <section className="trip-card" aria-labelledby="onboard-history">
        <h2 id="onboard-history">Active onboard parcels</h2>
        {filter}
        <div className="receive-table-scroll" role="region" aria-labelledby="onboard-history" tabIndex={0}>
          <table className="receive-table onboard-table" aria-labelledby="onboard-history">
            <thead><tr><th scope="col">Parcel reference</th><th scope="col">Stop</th><th scope="col">{previewTrip ? "Received at" : "Parcel created at"}</th></tr></thead>
            <tbody>
              {rows.map((parcel) => (
                <tr key={parcel.reference}>
                  <th scope="row">{parcel.reference}</th>
                  <td>{parcel.dropLocation}</td>
                  <td><time dateTime={parcel.receivedAt}>{receivedTime.format(new Date(parcel.receivedAt))}</time></td>
                </tr>
              ))}
              {parcels.length === 0 && <tr><td colSpan={3}>No parcels are currently on board.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Lists the declared value of each parcel included in the dashboard total. */
export function OnboardParcelValuePage({ trip, parcels }: OnboardPageProps) {
  const navigate = useNavigate();
  const { rows, filter, search, stop } = useDestination(parcels);
  const parcelsByReference = [...rows].sort((a, b) => a.reference.localeCompare(b.reference));
  const subtotal = rows.reduce((sum, p) => sum + Math.round(p.valueLkr * 100), 0) / 100;

  return (
    <div className="onboard-page">
      <BackIconButton ariaLabel="Back to onboard parcels" onClick={() => navigate("/onboard" + search, { replace: true })} />
      <section className="trip-card onboard-value-summary" aria-labelledby="onboard-value-title">
        <div>
          <h2 id="onboard-value-title">{previewTrip ? "Total onboard parcel value" : "Onboard order charges"}</h2>
          <p className="onboard-value-amount">LKR {valueFormat.format(trip.totalParcelValueLkr)}</p>
        </div>
        <div className="onboard-value-count">
          <p>{trip.parcelsOnBoard} {trip.parcelsOnBoard === 1 ? "parcel" : "parcels"} on board</p>
        </div>
      </section>

      <section className="trip-card onboard-value-list" aria-label="Parcel value breakdown">
        {filter}
        {stop && <p aria-live="polite">Destination subtotal: LKR {valueFormat.format(subtotal)}</p>}
        <div className="receive-table-scroll" role="region" aria-label="Parcel value breakdown" tabIndex={0}>
          <table className="receive-table onboard-value-table" aria-label="Parcel value breakdown">
            <thead><tr><th scope="col">Parcel reference no.</th><th scope="col">Description</th><th scope="col">{previewTrip ? "Parcel value (LKR)" : "Order charge (LKR)"}</th></tr></thead>
            <tbody>
              {parcelsByReference.map((parcel) => (
                <tr key={parcel.reference}>
                  <th scope="row">{parcel.reference}</th>
                  <td>{parcel.description}</td>
                  <td>LKR {valueFormat.format(parcel.valueLkr)}</td>
                </tr>
              ))}
              {parcels.length === 0 && <tr><td colSpan={3}>No parcels are currently on board.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
