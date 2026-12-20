// Shows the conductor's active trip, parcel metrics, and bus capacity.
import type { CSSProperties } from "react";
import { KpiCard, StatusBadge } from "@busbox/ui";
import { Link, useLocation } from "react-router-dom";
import bus from "../assets/trip/bus.svg";
import parcel from "../assets/trip/parcel.svg";
import delivered from "../assets/trip/delivered.svg";
import departedHub from "../assets/trip/hub-departed.svg";
import departedRoad from "../assets/trip/road-departed.svg";
import nextHub from "../assets/trip/hub-next.svg";
import upcomingHub from "../assets/trip/hub-upcoming.svg";
import upcomingRoad from "../assets/trip/road-upcoming.svg";
import type { AssignedTrip } from "../services/assignedTripService";

/** Renders the dashboard panels from the same assignment as the stop schedule. */
export function DashboardPage({ trip }: { trip: AssignedTrip }) {
  const { state } = useLocation();
  const parcelCount = String(trip.parcelsOnBoard).padStart(2, "0");
  const parcelValue = `LKR ${trip.totalParcelValueLkr.toLocaleString("en-LK")}`;

  return (
    <div className="conductor-dashboard">
      {typeof state?.confirmation === "string" && <p className="receive-feedback" role="status">{state.confirmation}</p>}
      <div className="trip-dashboard-grid">
        <section className="trip-card trip-assignment" aria-labelledby="assignment-title">
          <div className="trip-card-heading">
            <h2 id="assignment-title">Current assignment</h2>
            <StatusBadge label={trip.status} tone="red" />
          </div>
          <img className="trip-assignment-bus" src={bus} alt="" />
          <div className="trip-card-heading trip-assignment-route">
            <p className="trip-route-name">{trip.title}</p>
            <span className="trip-location">Ongoing · Near {trip.currentLocation}</span>
          </div>
          <p className="trip-muted">Bus {trip.busRegistration} · Trip {trip.tripNumber}</p>
          <TripTimeline trip={trip} />
          <dl className="trip-facts trip-assignment-facts">
            <div><dt>Next stop</dt><dd>{trip.nextStop.place}</dd></div>
            <div><dt>Estimated arrival</dt><dd>{trip.nextStop.plannedTime}</dd></div>
          </dl>
          <div className="trip-assignment-actions">
            <Link className="trip-stops-link" to="/trip/stops">View stops</Link>
            <Link className="onboard-value-link" to="/breakdown">Report breakdown</Link>
          </div>
        </section>

        <div className="trip-kpis">
          <KpiCard
            label="Parcels on board"
            value={parcelCount}
            helper={`${trip.handoversAtNextHub} handovers at the next hub`}
            icon={<img src={parcel} alt="" />}
          />
          <Link className="trip-delivered-link" to="/delivered">
            <KpiCard label="Parcels delivered" value={trip.parcelsDelivered} icon={<img src={delivered} alt="" />} />
          </Link>
          <Link className="trip-value" to="/onboard/value">
            <dl>
              <dt>Total onboard parcel value</dt>
              <dd>{parcelValue}</dd>
            </dl>
          </Link>
        </div>
      </div>

      <section className="trip-card trip-capacity" aria-labelledby="capacity-title">
        <div className="trip-card-heading">
          <div>
            <h2 id="capacity-title">Bus loading status</h2>
            <p className="trip-muted">{trip.busRegistration}</p>
          </div>
          <div className="trip-card-heading">
            <Link className="onboard-value-link" to="/onboard">View onboard parcels</Link>
            <StatusBadge label={trip.parcelSpacesLeft > 0 ? "Not fully loaded" : "Fully loaded"} tone="amber" />
          </div>
        </div>
        <dl className="trip-capacity-grid">
          <div><dt>Parcels on board</dt><dd>{parcelCount}</dd></div>
          <div><dt>Total parcel capacity</dt><dd>{trip.parcelCapacity}</dd></div>
          <div><dt>Parcel spaces left</dt><dd>{trip.parcelSpacesLeft}</dd></div>
        </dl>
      </section>
    </div>
  );
}

/** Maps the route landmarks and highlights the part of the route already traveled. */
function TripTimeline({ trip }: { trip: AssignedTrip }) {
  const passedIndex = trip.route.findIndex((point) => point.name === trip.currentLocation);
  const timelineStyle = {
    "--trip-point-count": trip.route.length,
    "--trip-progress": `${(passedIndex / (trip.route.length - 1)) * 100}%`,
  } as CSSProperties;

  return (
    <div className="trip-timeline-scroll" role="region" aria-label="Route timeline" tabIndex={0}>
      <ol className="trip-timeline" style={timelineStyle}>
        {trip.route.map((point, index) => {
          const isRoad = point.label === "road";
          const passed = index <= passedIndex;
          const isNext = point.name === trip.nextStop.place;
          const icon = isNext ? nextHub : isRoad
            ? (passed ? departedRoad : upcomingRoad)
            : (passed ? departedHub : upcomingHub);

          return (
            <li key={point.name} data-label={point.label} data-passed={passed} aria-current={isNext ? "step" : undefined}>
              <img src={icon} alt="" />
              <span>{point.name}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
