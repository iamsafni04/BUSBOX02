// Shows and confirms a batch handover between a hub and the conductor's bus.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import transferArrow from "../assets/receive/hub-to-bus.svg";
import type { AssignedTrip } from "../services/assignedTripService";
import "./HubHandoverPage.css";

interface HubParcel {
  reference: string;
  description: string;
  dropLocation: string;
  deliveryMethod: string;
  receivedAt?: string;
}

interface HubHandoverPageProps {
  trip: AssignedTrip;
  direction: "receive" | "dispatch";
  batch: {
    hubName: string;
    conductor: string;
    via: string;
    dropStops: string[];
    waiting: HubParcel[];
    received: HubParcel[];
    newlyTransferredCount: number;
  };
  onConfirm: (scanned: readonly string[]) => void;
}

const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });

/** Reviews the handover, validates scans, and confirms the batch as one operation. */
export function HubHandoverPage({ trip, direction, batch, onConfirm }: HubHandoverPageProps) {
  const [reference, setReference] = useState("");
  const [scanned, setScanned] = useState<string[]>([]);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const scanInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const shouldFocusScan = searchParams.get("scan") === "1";
  const isDispatch = direction === "dispatch";
  const bus = `Bus ${trip.busRegistration} · Trip ${trip.tripNumber}`;
  const manifestSize = batch.waiting.length + batch.received.length;
  const waitingLabel = isDispatch ? "Loaded on bus" : "Waiting at the hub";
  const receivedLabel = isDispatch ? "Received by hub" : "Received on the bus";
  const columnLabel = isDispatch ? "Receiving hub" : "Drop location";
  const staged = scanned.filter((reference) => batch.waiting.some((parcel) => parcel.reference === reference));
  const nextParcel = batch.waiting.find((parcel) => !scanned.includes(parcel.reference));
  const complete = batch.waiting.length === 0;
  const canConfirm = !complete && !nextParcel;
  const transferredParcels = `${batch.newlyTransferredCount} ${batch.newlyTransferredCount === 1 ? "parcel" : "parcels"}`;

  // The header's Scan QR action focuses this workflow when the hub screen is open.
  useEffect(() => {
    if (shouldFocusScan) {
      scanInput.current?.focus();
      setSearchParams({}, { replace: true });
    }
  }, [shouldFocusScan, setSearchParams]);

  /** Stages a reference only when it belongs to the waiting batch and is new. */
  function scanReference(value: string) {
    const label = value.trim().toUpperCase();
    if (batch.received.some((parcel) => parcel.reference === label)) {
      setMessage({ error: true, text: isDispatch ? `${label} has already been handed over.` : `${label} is already on the bus.` });
    } else if (scanned.includes(label)) {
      setMessage({ error: true, text: `${label} has already been scanned for this batch.` });
    } else if (!batch.waiting.some((parcel) => parcel.reference === label)) {
      setMessage({ error: true, text: "This reference is not assigned to the waiting batch." });
    } else {
      setScanned((current) => current.includes(label) ? current : [...current, label]);
      setReference("");
      setMessage({ error: false, text: `Scanned ${label}.` });
    }
  }

  /** Uses the same reference validation for manual entry and simulated scans. */
  function handleScan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    scanReference(reference);
  }

  /** Discards staging without changing parcel custody or the dashboard. */
  function cancelScans() {
    setScanned([]);
    setReference("");
    setMessage({ error: false, text: "Scans cleared." });
    scanInput.current?.focus();
  }

  /** Confirms the full manifest and clears the scan draft for the next batch. */
  function confirmScans() {
    if (!canConfirm) return;
    onConfirm(staged);
    setScanned([]);
    setReference("");
    setMessage(null);
  }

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
        <div><dt>Bus route</dt><dd>{trip.title} via {batch.via}</dd></div>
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
          <HubParcelTable parcels={batch.waiting} scanned={staged} titleId="hub-waiting-title" columnLabel={columnLabel}
            emptyMessage={isDispatch ? "No parcels on the bus are awaiting handover to this hub." : "No parcels waiting at this hub."} />

          {!complete && (
            <form className="hub-scan-form" onSubmit={handleScan}>
              <label htmlFor="hub-scan-reference">Parcel QR reference</label>
              <div className="receive-entry-controls">
                <input
                  id="hub-scan-reference"
                  ref={scanInput}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Enter a batch reference"
                  required
                />
                <Button type="submit" variant="outline">Add scan</Button>
              </div>
              <div className="hub-scan-actions">
                <Button type="button" variant="secondary" disabled={!nextParcel} onClick={() => nextParcel && scanReference(nextParcel.reference)}>
                  Simulate next scan
                </Button>
                <p className="trip-muted" role="status">{staged.length} of {batch.waiting.length} waiting parcels scanned</p>
              </div>
              {message && (
                <p className="receive-feedback" data-error={message.error} role={message.error ? "alert" : "status"}>
                  {message.text}
                </p>
              )}
            </form>
          )}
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

          {complete ? (
            <div className="receive-feedback" role="status">
              <span>{batch.newlyTransferredCount > 0
                ? `Batch confirmed. ${transferredParcels} ${isDispatch ? "handed over to the hub" : "added to the bus"}.`
                : "There is no batch to confirm."}</span>
              <div className="receive-feedback-links">
                <Link to="/dashboard">View dashboard</Link>
                <Link to="/onboard">View onboard parcels</Link>
              </div>
            </div>
          ) : (
            <div className="hub-confirm">
              <p className="trip-muted">Scan all waiting parcels before confirming the handover.</p>
              <div className="hub-scan-actions">
                <Button type="button" variant="outline" disabled={staged.length === 0} onClick={cancelScans}>Cancel scans</Button>
                <Button type="button" disabled={!canConfirm} onClick={confirmScans}>Confirm batch</Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Uses the same columns for both sides of the handover. */
function HubParcelTable({
  parcels, scanned = [], titleId, columnLabel, emptyMessage,
}: {
  parcels: HubParcel[];
  scanned?: string[];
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
                {scanned.includes(parcel.reference) && <span className="hub-scan-label">Scanned</span>}
              </th>
              <td>{parcel.description}<span>Condition: Intact</span></td>
              <td>{parcel.dropLocation}<span>{parcel.deliveryMethod}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
