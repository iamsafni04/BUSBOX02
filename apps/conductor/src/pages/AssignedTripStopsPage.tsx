// Shows the assigned trip's planned stops, actual times, and next-stop summary.
import { BackIconButton, StatusBadge } from "@busbox/ui";
import { useNavigate } from "react-router-dom";
import diamond from "../assets/trip/diamond.svg";
import roadMarker from "../assets/trip/road-marker.svg";
import type { AssignedTrip } from "../services/assignedTripService";

/** Presents the trip schedule and a direct return to the dashboard. */
export function AssignedTripStopsPage({ trip }: { trip: AssignedTrip }) {
  const navigate = useNavigate();

  return (
    <div className="trip-stops-page">
      <BackIconButton className="trip-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard", { replace: true })} />

      <section className="trip-card trip-card-heading" aria-labelledby="assigned-route">
        <div>
          <h2 className="trip-route-name" id="assigned-route">{trip.title}</h2>
          <p className="trip-muted">Bus {trip.busRegistration} · Trip {trip.tripNumber}</p>
        </div>
        <StatusBadge label={trip.status} tone="red" />
      </section>

      <div className="trip-stops-grid">
        <section className="trip-card" aria-labelledby="schedule-title">
          <h2 id="schedule-title">Trip stop schedule</h2>
          <p className="trip-muted">Sample schedule · Sri Lanka time</p>
          <div className="trip-table-scroll" role="region" aria-label="Trip stop schedule" tabIndex={0}>
            <table className="trip-table" aria-labelledby="schedule-title">
              <thead>
                <tr><th scope="col">#</th><th scope="col">Stop</th><th scope="col">Planned</th><th scope="col">Actual</th><th scope="col">Status</th></tr>
              </thead>
              <tbody>
                {trip.stops.map((stop, index) => {
                  const isNext = index === trip.nextStopIndex;
                  const isRoad = stop.type === "Roadside stop";
                  const label = isNext ? "Next stop" : stop.actualTime ? "Departed" : "Scheduled";
                  const tone = isNext ? "red" : stop.actualTime ? "green" : "gray";

                  return (
                    <tr key={stop.name} data-next={isNext}>
                      <td>{String(index + 1).padStart(2, "0")}</td>
                      <th scope="row">
                        <div className="trip-stop-name">
                          <span className="trip-stop-marker" data-road={isRoad}>
                            <img src={isRoad ? roadMarker : diamond} alt="" />
                          </span>
                          <div>{stop.name}<span className="trip-muted">{stop.type}</span></div>
                        </div>
                      </th>
                      <td>{stop.plannedTime}</td>
                      <td>{stop.actualTime ?? "—"}</td>
                      <td><StatusBadge label={label} tone={tone} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="trip-card trip-next-stop" aria-labelledby="next-stop-title">
          <h2 id="next-stop-title">Next stop</h2>
          <p className="trip-route-name">{trip.nextStop.place}</p>
          <p className="trip-muted">{trip.nextStop.type} · Stop {trip.nextStopIndex + 1} of {trip.stops.length}</p>
          <dl className="trip-facts">
            <div><dt>Estimated arrival</dt><dd>{trip.nextStop.plannedTime}</dd></div>
            <div><dt>Previous stop</dt><dd>{trip.previousStop.place}</dd></div>
            <div><dt>Stops departed</dt><dd>{trip.departedCount} of {trip.stops.length}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}
