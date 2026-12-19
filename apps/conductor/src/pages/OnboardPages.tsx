// Shows the assigned bus inventory, remaining capacity, and declared parcel values.
import { BackIconButton, StatusBadge } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import type { AssignedTrip } from "../services/assignedTripService";
import type { OnboardParcel } from "../services/onboardParcelService";
import "./OnboardPages.css";

interface OnboardPageProps {
  trip: AssignedTrip;
  parcels: OnboardParcel[];
}

const receivedTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});

const valueFormat = new Intl.NumberFormat("en-LK");

/** Shows the bus capacity and every parcel currently held on board. */
export function OnboardParcelsPage({ trip, parcels }: OnboardPageProps) {
  const navigate = useNavigate();
  const busIsFull = trip.parcelSpacesLeft === 0;

  return (
    <div className="onboard-page">
      <BackIconButton className="onboard-mobile-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <section className="trip-card onboard-capacity" aria-labelledby="onboard-details">
        <div className="trip-card-heading">
          <div>
            <h2 id="onboard-details">Onboard parcel details</h2>
            <p className="trip-muted">Onboard load &amp; free slots</p>
          </div>
          <Link className="onboard-value-link" to="/onboard/value">View parcel value</Link>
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
        <h2 id="onboard-history">Onboard parcel history</h2>
        <p className="trip-muted">Active onboard parcels</p>
        <div className="receive-table-scroll" role="region" aria-labelledby="onboard-history" tabIndex={0}>
          <table className="receive-table onboard-table" aria-labelledby="onboard-history">
            <thead><tr><th scope="col">Parcel reference</th><th scope="col">Stop</th><th scope="col">Date &amp; time</th></tr></thead>
            <tbody>
              {parcels.map((parcel) => (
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
  const parcelsByReference = [...parcels].sort((a, b) => a.reference.localeCompare(b.reference));

  return (
    <div className="onboard-page">
      <BackIconButton ariaLabel="Back to onboard parcels" onClick={() => navigate("/onboard", { replace: true })} />
      <section className="trip-card onboard-value-summary" aria-labelledby="onboard-value-title">
        <div>
          <h2 id="onboard-value-title">Total onboard parcel value</h2>
          <p className="onboard-value-amount">LKR {valueFormat.format(trip.totalParcelValueLkr)}</p>
        </div>
        <div className="onboard-value-count">
          <p>{trip.parcelsOnBoard} {trip.parcelsOnBoard === 1 ? "parcel" : "parcels"} on board</p>
          <p className="trip-muted">Sample data</p>
        </div>
      </section>

      <section className="trip-card onboard-value-list" aria-label="Parcel value breakdown">
        <div className="receive-table-scroll" role="region" aria-label="Parcel value breakdown" tabIndex={0}>
          <table className="receive-table onboard-value-table" aria-label="Parcel value breakdown">
            <thead><tr><th scope="col">Parcel reference no.</th><th scope="col">Description</th><th scope="col">Parcel value (LKR)</th></tr></thead>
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
