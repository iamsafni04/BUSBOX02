// Lets the conductor scan and confirm the parcels assigned to their bus at the hub.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import transferArrow from "../assets/receive/hub-to-bus.svg";
import type { AssignedTrip } from "../services/assignedTripService";
import type { getHubBatch } from "../services/hubBatchService";
import "./ReceiveByHubPage.css";

type HubBatch = ReturnType<typeof getHubBatch>;
type HubParcel = HubBatch["waiting"][number];

interface ReceiveByHubPageProps {
  trip: AssignedTrip;
  batch: HubBatch;
  onConfirm: (scanned: readonly string[]) => void;
}

const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });

/** Reviews the handover, validates scans, and confirms the batch as one operation. */
export function ReceiveByHubPage({ trip, batch, onConfirm }: ReceiveByHubPageProps) {
  const [reference, setReference] = useState("");
  const [scanned, setScanned] = useState<string[]>([]);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const scanInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const shouldFocusScan = searchParams.get("scan") === "1";
  const nextParcel = batch.waiting.find((parcel) => !scanned.includes(parcel.reference));
  const complete = batch.waiting.length === 0;
  const canConfirm = !complete && !nextParcel;
  const dropStops = [...new Set(batch.parcels.map(({ dropLocation }) => dropLocation))];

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
      setMessage({ error: true, text: `${label} is already on the bus.` });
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

  return (
    <div className="hub-receive-page">
      <div className="receive-mobile-nav">
        <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
        <Link to="/receive/customer">Receive by customer</Link>
      </div>
      <dl className="trip-card hub-assignment">
        <div><dt>Conductor</dt><dd>{batch.conductor}</dd></div>
        <div><dt>Bus route</dt><dd>{trip.title} via {batch.via}</dd></div>
        <div><dt>Parcel drop stops</dt><dd>{dropStops.map((stop) => <span key={stop}>{stop}</span>)}</dd></div>
      </dl>

      <div className="hub-tables">
        <section className="trip-card hub-parcel-card" aria-labelledby="hub-waiting-title">
          <div className="trip-card-heading">
            <div>
              <h2 id="hub-waiting-title">Waiting at the hub</h2>
              <p className="trip-muted">{batch.sourceHub}</p>
            </div>
            <StatusBadge label={`${batch.waiting.length} / ${batch.parcels.length}`} tone="red" />
          </div>
          <HubParcelTable parcels={batch.waiting} scanned={scanned} titleId="hub-waiting-title" />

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
                <p className="trip-muted" role="status">{scanned.length} of {batch.waiting.length} waiting parcels scanned</p>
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
              <h2 id="hub-received-title">Received on the bus</h2>
              <p className="trip-muted">Bus {trip.busRegistration} · Trip {trip.tripNumber}</p>
            </div>
            <StatusBadge label={`${batch.received.length} / ${batch.parcels.length}`} tone="green" />
          </div>
          <HubParcelTable parcels={batch.received} titleId="hub-received-title" />

          {complete ? (
            <div className="receive-feedback" role="status">
              <span>Batch confirmed. {batch.newlyReceivedCount} parcels added to the bus.</span>
              <div className="receive-feedback-links">
                <Link to="/dashboard">View dashboard</Link>
                <Link to="/onboard">View onboard parcels</Link>
              </div>
            </div>
          ) : (
            <div className="hub-confirm">
              <p className="trip-muted">Scan all waiting parcels before confirming the handover.</p>
              <div className="hub-scan-actions">
                <Button type="button" variant="outline" disabled={scanned.length === 0} onClick={cancelScans}>Cancel scans</Button>
                <Button type="button" disabled={!canConfirm} onClick={() => onConfirm(scanned)}>Confirm batch</Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Uses the same columns for both sides of the handover. */
function HubParcelTable({ parcels, scanned = [], titleId }: { parcels: HubParcel[]; scanned?: string[]; titleId: string }) {
  if (parcels.length === 0) return <p className="trip-muted">No parcels waiting at this hub.</p>;

  return (
    <div className="receive-table-scroll" role="region" aria-labelledby={titleId} tabIndex={0}>
      <table className="receive-table hub-parcel-table" aria-labelledby={titleId}>
        <thead><tr><th scope="col">Reference no.</th><th scope="col">Parcel details</th><th scope="col">Drop location</th></tr></thead>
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
