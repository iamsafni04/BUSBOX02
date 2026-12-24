// Lets a conductor review and confirm customer pickups by booking number or QR reader.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ConductorSession } from "../services/conductorAuth";
import { previewTrip } from "../services/dashboardService";
import { lookupPickup, recordPickup, type PickupReview } from "../services/pickupService";
import qrGuide from "../assets/receive/qr-guide.svg";
import {
  DEMO_BOOKING_NUMBER,
  DEMO_SCAN_REFERENCE,
  findCustomerParcel,
  getCustomerReceiveHistory,
  type PickupReceipt,
} from "../services/customerParcelService";
import "./ReceiveByCustomerPage.css";

type DialogStage =
  | { kind: "scan" }
  | { kind: "review"; parcel: NonNullable<ReturnType<typeof findCustomerParcel>> | PickupReview; source: "manual" | "scan" };

interface ReceiveByCustomerPageProps {
  session: ConductorSession;
  pickups: PickupReceipt[];
  onReceive: (bookingNumber: string) => void;
}

const receiptDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric",
});
const receiptTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit",
});

/** Shows manual entry, parcel scanning, and the current tab's receive history. */
export function ReceiveByCustomerPage({ session, pickups, onReceive }: ReceiveByCustomerPageProps) {
  const [reference, setReference] = useState("");
  const [stage, setStage] = useState<DialogStage | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [scanError, setScanError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const jumpToScan = searchParams.get("scan") === "1";
  // Live receipts stay in memory only and never enter preview storage.
  const [receipts, setReceipts] = useState<(PickupReview & { receivedAt: string })[]>([]);
  const history = previewTrip ? getCustomerReceiveHistory(pickups) : receipts;
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => request.current?.abort(), []);

  // A Scan QR action in the shared header opens this same scanner.
  useEffect(() => {
    if (jumpToScan && !busy) {
      setScanError("");
      setMessage(null);
      setStage({ kind: "scan" });
      setSearchParams({}, { replace: true });
    }
  }, [jumpToScan, setSearchParams, busy]);

  // Use the browser's modal focus trap and announce each new step.
  useEffect(() => {
    if (!stage || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    if (stage.kind === "scan" && !previewTrip) dialog.current.querySelector("input")?.focus();
    else dialogTitle.current?.focus();
  }, [stage]);

  /** Opens a fresh scanner and clears messages from a previous attempt. */
  function openScan() {
    setScanError("");
    setMessage(null);
    setStage({ kind: "scan" });
  }

  /** Resolves the manual reference or captured QR label before showing the confirmation step. */
  async function reviewParcel(value: string, source: "manual" | "scan") {
    if (!previewTrip) {
      if (request.current) return;
      const controller = new AbortController();
      request.current = controller;
      setBusy(true);
      setMessage(null);
      setScanError("");
      try {
        if (!value.trim()) throw new Error();
        const parcel = await lookupPickup(session, value, source === "scan", controller.signal);
        if (controller.signal.aborted) return;
        if (parcel) setStage({ kind: "review", parcel, source });
        else {
          const text = "Pickup unavailable. Check booking status, payment, trip assignment and capacity.";
          if (source === "scan") setScanError(text);
          else setMessage({ error: true, text });
        }
      } catch {
        const text = "Could not verify this booking. Check the reference and connection.";
        if (source === "scan") setScanError(text);
        else setMessage({ error: true, text });
      } finally {
        request.current = null;
        setBusy(false);
      }
      return;
    }
    const parcel = findCustomerParcel(value, pickups);
    if (parcel?.status === "BOOKED") {
      setMessage(null);
      setStage({ kind: "review", parcel, source });
      return;
    }

    const text = parcel
      ? `${parcel.reference} has already been received.`
      : "No booking matches that reference number.";
    if (source === "scan") setScanError(text);
    else setMessage({ error: true, text });
  }

  /** Looks up the submitted reference without recording custody. */
  function handleReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reviewParcel(reference, "manual");
  }

  /** Records custody only after the conductor confirms the review. */
  async function confirmPickup() {
    if (stage?.kind !== "review") return;
    const { parcel } = stage;
    if (request.current) return;
    if ("key" in parcel) {
      const controller = new AbortController();
      request.current = controller;
      setBusy(true);
      try {
        const receivedAt = await recordPickup(session, parcel, controller.signal);
        if (controller.signal.aborted) return;
        setReceipts(previous => [{ ...parcel, receivedAt }, ...previous]);
      } catch {
        dialog.current?.close();
        setMessage({ error: true, text: "Pickup not confirmed. Check custody with the hub before retrying." });
        return;
      } finally {
        request.current = null;
        setBusy(false);
      }
    } else onReceive(parcel.bookingNumber);
    dialog.current?.close();
    setReference("");
    setMessage({ error: false, text: `Received ${parcel.reference}. Added to parcels on board.` });
  }

  return (
    <div className="receive-page">
      <div className="receive-mobile-nav">
        <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
        <Link to="/receive/hub">Receive by hub</Link>
      </div>
      <div className="receive-entry-grid">
        <form className="trip-card receive-reference" onSubmit={handleReference}>
          <label htmlFor="receive-reference">Reference number</label>
          <div className="receive-entry-controls">
            <input
              id="receive-reference"
              ref={input} disabled={busy}
              value={reference}
              onChange={(event) => {
                setReference(event.target.value);
                setMessage(null);
              }}
              placeholder="Enter the reference no."
              aria-describedby="receive-reference-hint"
              required
            />
            <Button type="submit" disabled={busy}>Look up</Button>
          </div>
          <p className="trip-muted" id="receive-reference-hint">{previewTrip ? "Try booking reference " + DEMO_BOOKING_NUMBER : "Enter the customer booking number."}</p>
        </form>

        <section className="trip-card receive-qr" aria-labelledby="receive-qr-title">
          <h2 id="receive-qr-title">Parcel QR code</h2>
          <div className="receive-entry-controls">
            <p className="trip-muted">Scan the parcel label.</p>
            <Button type="button" variant="outline" disabled={busy} onClick={openScan}>Scan QR code</Button>
          </div>
        </section>
      </div>

      {message && (
        <div className="receive-feedback" data-error={message.error} role={message.error ? "alert" : "status"}>
          <span>{message.text}</span>
          {!message.error && (
            <div className="receive-feedback-links">
              <Link to="/dashboard">View dashboard</Link>
              {previewTrip && <Link to="/onboard">View onboard parcels</Link>}
            </div>
          )}
        </div>
      )}

      <section className="trip-card" aria-labelledby="receive-history-title">
        <h2 id="receive-history-title">Receive history</h2>
        <p className="trip-muted">{previewTrip ? "Customer parcel intake" : "Confirmed while this page is open"}</p>
        <div className="receive-table-scroll" role="region" aria-label="Receive history" tabIndex={0}>
          <table className="receive-table" aria-labelledby="receive-history-title">
            <thead>
              <tr>
                <th scope="col">Reference no.</th><th scope="col">Sender</th>
                <th scope="col">Recipient</th><th scope="col">Parcel details</th><th scope="col">Received at</th>
              </tr>
            </thead>
            <tbody>
              {history.map((parcel) => (
                <tr key={parcel.bookingNumber}>
                  <th scope="row">{parcel.reference}</th>
                  <td>{parcel.senderName}<span>{parcel.senderPhone}</span></td>
                  <td>{parcel.receiverName}<span>{parcel.receiverPhone}</span></td>
                  <td>{parcel.description}{parcel.note && <span>Note: {parcel.note}</span>}</td>
                  <td>
                    <time dateTime={parcel.receivedAt}>
                      {receiptDate.format(new Date(parcel.receivedAt))}
                      <span>{receiptTime.format(new Date(parcel.receivedAt))}</span>
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <dialog ref={dialog} className="receive-dialog" aria-labelledby="receive-dialog-title" onCancel={event => { if (busy) event.preventDefault(); }} onClose={() => setStage(null)}>
        {stage?.kind === "scan" && (
          <div className="receive-dialog-content">
            <div>
              <h2 ref={dialogTitle} tabIndex={-1} id="receive-dialog-title">Scan parcel QR code</h2>
              <p className="trip-muted">{previewTrip ? "Center the QR code inside the frame." : "Use a USB or Bluetooth QR reader, then press Enter."}</p>
            </div>
            {previewTrip ? <div className="receive-scan-preview"><img src={qrGuide} alt="" /></div> : (
              <form className="receive-entry-controls" onSubmit={event => {
                event.preventDefault();
                const field = event.currentTarget.elements.namedItem("qr") as HTMLInputElement;
                void reviewParcel(field.value, "scan");
                field.value = "";
              }}>
                <input name="qr" type="password" autoComplete="off" aria-label="QR token" required disabled={busy} />
                <Button type="submit" disabled={busy}>Verify QR</Button>
              </form>
            )}
            {scanError && <p className="receive-feedback" data-error="true" role="alert">{scanError}</p>}
            {busy ? <p role="status">Verifying pickup...</p> : <div className="receive-dialog-actions">
              <BackIconButton ariaLabel="Back to Receive by Customer" onClick={() => dialog.current?.close()} />
              <Button type="button" variant="outline" onClick={() => { dialog.current?.close(); input.current?.focus(); }}>
                Enter manually
              </Button>
              {previewTrip && <Button type="button" onClick={() => reviewParcel(DEMO_SCAN_REFERENCE, "scan")}>Simulate scan</Button>}
            </div>}
          </div>
        )}
        {stage?.kind === "review" && (
          <div className="receive-dialog-content">
            <div>
              {stage.source === "scan" && <StatusBadge label="QR code captured" tone="green" />}
              <h2 ref={dialogTitle} tabIndex={-1} id="receive-dialog-title">Review reference number</h2>
              <p className="trip-muted">Check that the reference matches the parcel label before confirming.</p>
            </div>
            <dl className="receive-review">
              <div className="receive-review-reference">
                <dt>Reference number</dt>
                <dd>{stage.parcel.reference}</dd>
              </div>
              <div><dt>Sender</dt><dd>{stage.parcel.senderName}</dd></div>
              <div><dt>Recipient</dt><dd>{stage.parcel.receiverName}</dd></div>
              <div><dt>Parcel</dt><dd>{stage.parcel.description}</dd></div>
              {"spacesLeft" in stage.parcel && <div><dt>Payment / spaces left</dt><dd>Paid / {stage.parcel.spacesLeft}</dd></div>}
            </dl>
            {busy ? <p role="status">Verifying pickup...</p> : <div className="receive-dialog-actions" data-review="true">
              <BackIconButton
                ariaLabel={stage.source === "scan" ? "Back to scanner" : "Back to reference entry"}
                onClick={stage.source === "scan" ? openScan : () => dialog.current?.close()}
              />
              {stage.source === "scan" && <Button type="button" variant="outline" onClick={openScan}>Scan again</Button>}
              <Button type="button" onClick={confirmPickup}>Confirm</Button>
            </div>}
          </div>
        )}
      </dialog>
    </div>
  );
}
