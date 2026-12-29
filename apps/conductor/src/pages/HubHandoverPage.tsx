// Shows read-only parcel manifests for hub-controlled handovers.
import { BackIconButton, StatusBadge } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import transferArrow from "../assets/receive/hub-to-bus.svg";
import type { AssignedTrip } from "../services/assignedTripService";
import "./HubHandoverPage.css";

interface HubParcel {
  reference: string;
  description: string;
  dropLocation: string;
  deliveryMethod: string;
  receivedAt?: string;
  condition?: string;
}

interface HubHandoverPageProps {
  trip: Pick<AssignedTrip, "busRegistration" | "tripNumber" | "title">;
  batch: {
    hubName: string;
    conductor: string;
    via: string;
    dropStops: string[];
    waiting: HubParcel[];
    received: HubParcel[];
  };
  direction: "receive" | "dispatch";
}

const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });

/** Shows the waiting and received lists without changing custody. */
export function HubHandoverPage({ trip, direction, batch }: HubHandoverPageProps) {
  const navigate = useNavigate();
  const isDispatch = direction === "dispatch";
  const bus = `Bus ${trip.busRegistration} · Trip ${trip.tripNumber}`;
  const manifestSize = batch.waiting.length + batch.received.length;
  const waitingLabel = isDispatch ? "Awaiting hub receipt" : "Waiting at the hub";
  const receivedLabel = isDispatch ? "Received by hub" : "Received on the bus";
  const columnLabel = isDispatch ? "Receiving hub" : "Drop location";

  return (
    <div className="hub-receive-page">
      <div className="receive-mobile-nav">
        <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
        <Link to={isDispatch ? "/dispatch/customer" : "/receive/customer"}>
          {isDispatch ? "Dispatch by customer" : "Receive by customer"}
        </Link>
      </div>
      <dl className="trip-card hub-assignment">
        <div><dt>Conductor</dt><dd>{batch.conductor}</dd></div>
        <div><dt>Bus route</dt><dd>{trip.title}{batch.via && " via " + batch.via}</dd></div>
        <div><dt>Parcel drop stops</dt><dd>{batch.dropStops.map((stop) => <span key={stop}>{stop}</span>)}</dd></div>
      </dl>

      <div className="hub-tables">
        <section className="trip-card hub-parcel-card" aria-labelledby="hub-waiting-title">
          <div className="trip-card-heading">
            <div>
              <h2 id="hub-waiting-title">{waitingLabel}</h2>
              <p className="trip-muted">{isDispatch ? bus : batch.hubName}</p>
            </div>
            <StatusBadge label={`${batch.waiting.length} / ${manifestSize}`} tone="red" />
          </div>
          <HubParcelTable parcels={batch.waiting} titleId="hub-waiting-title" columnLabel={columnLabel}
            emptyMessage={isDispatch ? "No parcels are awaiting receipt at this hub." : "No parcels waiting at this hub."} />
        </section>

        <div className="hub-transfer-arrow" aria-hidden="true"><img src={transferArrow} alt="" /></div>

        <section className="trip-card hub-parcel-card" aria-labelledby="hub-received-title">
          <div className="trip-card-heading">
            <div>
              <h2 id="hub-received-title">{receivedLabel}</h2>
              <p className="trip-muted">{isDispatch ? batch.hubName : bus}</p>
            </div>
            <StatusBadge label={`${batch.received.length} / ${manifestSize}`} tone="green" />
          </div>
          <HubParcelTable parcels={batch.received} titleId="hub-received-title" columnLabel={columnLabel}
            emptyMessage={isDispatch ? "This hub has not received any parcels from the bus yet." : "No parcels received on the bus yet."} />

          <p className="trip-muted">
            {isDispatch ? "Only hub staff can confirm receipt. Unloading alone does not confirm delivery to the hub." : "Only hub staff can add parcels to this bus."}
          </p>
        </section>
      </div>
    </div>
  );
}

/** Uses the same columns for both sides of the handover. */
function HubParcelTable({
  parcels, titleId, columnLabel, emptyMessage,
}: {
  parcels: HubParcel[];
  titleId: string;
  columnLabel: string;
  emptyMessage: string;
}) {
  if (parcels.length === 0) return <p className="trip-muted">{emptyMessage}</p>;

  return (
    <div className="receive-table-scroll" role="region" aria-labelledby={titleId} tabIndex={0}>
      <table className="receive-table hub-parcel-table" aria-labelledby={titleId}>
        <thead><tr><th scope="col">Reference no.</th><th scope="col">Parcel details</th><th scope="col">{columnLabel}</th></tr></thead>
        <tbody>
          {parcels.map((parcel) => (
            <tr key={parcel.reference}>
              <th scope="row">
                {parcel.reference}
                {parcel.receivedAt && <time dateTime={parcel.receivedAt}>{timeFormat.format(new Date(parcel.receivedAt))}</time>}
              </th>
              <td>{parcel.description}{parcel.condition && <span>Condition: {parcel.condition}</span>}</td>
              <td>{parcel.dropLocation}<span>{parcel.deliveryMethod}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
