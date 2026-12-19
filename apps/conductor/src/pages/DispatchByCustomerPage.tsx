// Guides the conductor through a demo customer handover and its two verification steps.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import finder from "../assets/dispatch/finder.svg";
import modules from "../assets/dispatch/modules.svg";
import qrGuide from "../assets/receive/qr-guide.svg";
import {
  createDemoDispatchCode, findDispatchReference, isCustomerDispatchParcel,
  type DispatchParcel, type getCustomerDispatchHistory,
} from "../services/customerDispatchService";
import type { OnboardParcel } from "../services/onboardParcelService";
import "./DispatchByCustomerPage.css";

type Stage =
  | { kind: "identify" | "reference" }
  | { kind: "receiver"; parcel: DispatchParcel; billChecked: boolean }
  | { kind: "otp"; parcel: DispatchParcel; billChecked: boolean; code: string }
  | { kind: "bill"; otpVerifiedParcel?: DispatchParcel }
  | { kind: "success"; parcel: DispatchParcel };

type DispatchHistory = ReturnType<typeof getCustomerDispatchHistory>;

interface DispatchByCustomerPageProps {
  parcels: OnboardParcel[];
  history: DispatchHistory;
  onDispatch: (reference: string) => void;
}

const handoverTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});

/** Coordinates the reference, receiver, OTP, bill, and success screens. */
export function DispatchByCustomerPage({ parcels, history, onDispatch }: DispatchByCustomerPageProps) {
  const [stage, setStage] = useState<Stage>({ kind: "identify" });
  const [reference, setReference] = useState("");
  const [otp, setOtp] = useState("");
  const [billReference, setBillReference] = useState("");
  const [showBill, setShowBill] = useState(false);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  const dispatchable = parcels.filter(isCustomerDispatchParcel);
  const sample = dispatchable[0];
  const firstBillReference = sample?.reference ?? "";
  const restart = searchParams.get("start") === "1";
  const scan = searchParams.get("scan") === "1";

  // Start a fresh dispatch or open the bill scanner from the shared header.
  useEffect(() => {
    if (restart || scan) {
      setError("");
      setReference("");
      setOtp("");
      setBillReference(scan ? firstBillReference : "");
      setShowBill(false);
      setStage({ kind: scan ? "bill" : "identify" });
      setSearchParams({}, { replace: true });
    }
  }, [firstBillReference, restart, scan, setSearchParams]);

  // Announce each new step without leaving focus on a removed control.
  useEffect(() => {
    if (stage.kind !== "identify") heading.current?.focus();
  }, [stage]);

  /** Changes the current step and clears feedback from the previous step. */
  function go(next: Stage) {
    setError("");
    setStage(next);
  }

  /** Finds an eligible customer parcel and explains unusable references. */
  function lookupParcel(input: string) {
    const matched = findDispatchReference(input, parcels);
    const parcel = parcels.find((item) => item.reference === matched);
    if (!parcel) {
      setError(findDispatchReference(input, history) ? "This parcel has already been delivered." : "This parcel is not on the assigned bus.");
      return;
    }
    if (!isCustomerDispatchParcel(parcel)) {
      setError("This parcel is assigned to a hub handover.");
      return;
    }
    return parcel;
  }

  /** Looks up the entered reference without changing parcel custody. */
  function findParcel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parcel = lookupParcel(reference);
    if (parcel) go({ kind: "receiver", parcel, billChecked: false });
  }

  /** Sets up a sample bill for identification or for the already verified receiver. */
  function openBillScanner(otpVerifiedParcel?: DispatchParcel) {
    setBillReference(otpVerifiedParcel?.reference ?? firstBillReference);
    setShowBill(false);
    go({ kind: "bill", otpVerifiedParcel });
  }

  /** Finishes only after both verification steps have been accepted. */
  function finishDispatch(parcel: DispatchParcel) {
    if (!parcels.some((item) => item.reference === parcel.reference)) {
      setError("This parcel is no longer on the assigned bus.");
      return;
    }
    onDispatch(parcel.reference);
    go({ kind: "success", parcel });
  }

  /** Checks the generated six-digit demo code before allowing a handover. */
  function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stage.kind !== "otp") return;
    if (otp !== stage.code) {
      setError("The code does not match. Enter the six-digit code shown on this screen.");
      return;
    }
    if (stage.billChecked) finishDispatch(stage.parcel);
    else openBillScanner(stage.parcel);
  }

  /** Simulates decoding a bill and checks that it belongs to the parcel being handed over. */
  function scanBill() {
    if (stage.kind !== "bill") return;
    const parcel = lookupParcel(billReference);
    if (!parcel) return;
    if (!stage.otpVerifiedParcel) go({ kind: "receiver", parcel, billChecked: true });
    else if (parcel.reference !== stage.otpVerifiedParcel.reference) {
      setError("This bill belongs to a different parcel.");
    } else {
      finishDispatch(parcel);
    }
  }

  /** Returns to parcel identification so no previous verification is retained. */
  function restartDispatch() {
    setReference("");
    go({ kind: "identify" });
  }

  const feedback = error && <p className="receive-feedback" data-error="true" role="alert">{error}</p>;

  return (
    <div className="dispatch-page">
      {stage.kind === "identify" && (
        <>
          <div className="receive-mobile-nav">
            <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
            <Link to="/dispatch/hub">Dispatch by hub</Link>
          </div>
          <section className="trip-card dispatch-card" aria-labelledby="dispatch-identify">
            <div>
              <h2 id="dispatch-identify">Identify the parcel</h2>
              <p className="trip-muted">Enter the reference or scan the receiver’s bill QR.</p>
            </div>
            <div className="dispatch-identify-controls">
              <div>
                <p id="dispatch-reference-label" className="dispatch-label">Parcel reference no.</p>
                <button className="dispatch-reference-trigger" type="button" aria-describedby="dispatch-reference-label" onClick={() => go({ kind: "reference" })}>
                  Enter parcel reference
                </button>
              </div>
              <span className="trip-muted">or</span>
              <Button variant="secondary" type="button" icon={<DispatchQrIcon />} disabled={!sample} onClick={() => openBillScanner()}>
                Scan receiver bill QR
              </Button>
            </div>
            {!sample && <p className="trip-muted">No parcels on this bus are waiting for customer dispatch.</p>}
          </section>
          <CustomerDispatchHistory history={history} />
        </>
      )}

      {stage.kind === "reference" && (
        <form className="trip-card dispatch-card" onSubmit={findParcel}>
          <BackIconButton ariaLabel="Back to parcel identification" onClick={restartDispatch} />
          <div>
            <h2 ref={heading} tabIndex={-1}>Enter parcel reference</h2>
            <p className="trip-muted">Enter the full reference or the last four digits of a BB-2026 reference.{sample && ` Example: ${sample.reference}.`}</p>
          </div>
          <div className="dispatch-field dispatch-reference-field">
            <label htmlFor="dispatch-reference">Parcel reference no.</label>
            <input id="dispatch-reference" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="BB-2026-" maxLength={24} required />
          </div>
          <DispatchKeypad onDigit={(digit) => setReference((value) => value.length < 24 ? value + digit : value)} onClear={() => setReference("")} />
          {feedback}
          <div><Button type="submit">Find parcel</Button></div>
        </form>
      )}

      {stage.kind === "receiver" && (
        <>
          <section className="trip-card dispatch-card" aria-labelledby="dispatch-receiver">
            <div>
              <h2 ref={heading} tabIndex={-1} id="dispatch-receiver">Confirm receiver details</h2>
              <p className="trip-muted">Confirm the receiver’s details, then generate the OTP.</p>
            </div>
            <dl className="dispatch-receiver-fields">
              <DispatchDetail label="Parcel reference no.">{stage.parcel.reference}</DispatchDetail>
              <DispatchDetail label="Receiver name">{stage.parcel.customerReceiver.name}</DispatchDetail>
              <DispatchDetail label="Receiver phone number">{stage.parcel.customerReceiver.phone}</DispatchDetail>
            </dl>
            <div className="dispatch-actions">
              <Button type="button" onClick={() => {
                setOtp("");
                go({ kind: "otp", parcel: stage.parcel, billChecked: stage.billChecked, code: createDemoDispatchCode() });
              }}>Generate OTP</Button>
              <Button type="button" variant="secondary" onClick={restartDispatch}>Find another parcel</Button>
            </div>
          </section>
          <CustomerDispatchHistory history={history} />
        </>
      )}

      {stage.kind === "otp" && (
        <div className="dispatch-split">
          <form className="trip-card dispatch-card" onSubmit={verifyOtp}>
            <div>
              <h2 ref={heading} tabIndex={-1}>Verify customer OTP</h2>
              <p className="trip-muted">Enter the code shown below.</p>
            </div>
            <div className="dispatch-field">
              <label htmlFor="dispatch-otp">Entered code</label>
              <input id="dispatch-otp" value={otp} maxLength={6} inputMode="numeric" autoComplete="off" onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} required />
            </div>
            <DispatchKeypad onDigit={(digit) => setOtp((value) => (value + digit).slice(0, 6))} onClear={() => setOtp("")} />
            {feedback}
            <div><Button type="submit">{stage.billChecked ? "Verify OTP and confirm dispatch" : "Verify OTP"}</Button></div>
          </form>
          <section className="trip-card dispatch-card" aria-labelledby="otp-details">
            <h2 id="otp-details">Dispatch details</h2>
            <dl className="dispatch-facts">
              <DispatchDetail label="Parcel reference">{stage.parcel.reference}</DispatchDetail>
              <DispatchDetail label="Receiver phone">{maskPhone(stage.parcel.customerReceiver.phone)}</DispatchDetail>
              <DispatchDetail label="Generated code"><output id="dispatch-demo-code">{stage.code}</output></DispatchDetail>
            </dl>
            <BackIconButton ariaLabel="Back to receiver details" onClick={() => go({ kind: "receiver", parcel: stage.parcel, billChecked: stage.billChecked })} />
          </section>
        </div>
      )}

      {stage.kind === "bill" && (
        <div className="dispatch-split">
          <section className="trip-card dispatch-card" aria-labelledby="dispatch-scan-title">
            <div>
              <h2 ref={heading} tabIndex={-1} id="dispatch-scan-title">Scan receiver bill QR</h2>
              <p className="trip-muted">{stage.otpVerifiedParcel ? "Check the bill against the verified parcel before confirming dispatch." : "Scan the receiver’s bill to fill in the reference."}</p>
            </div>
            <div className="receive-scan-preview"><img src={qrGuide} alt="" /></div>
            {feedback}
            <div className="dispatch-actions">
              <Button type="button" onClick={scanBill} disabled={!billReference}>Simulate bill QR scan</Button>
              <BackIconButton
                ariaLabel={stage.otpVerifiedParcel ? "Back to receiver details" : "Back to parcel identification"}
                onClick={() => stage.otpVerifiedParcel
                  ? go({ kind: "receiver", parcel: stage.otpVerifiedParcel, billChecked: false })
                  : restartDispatch()}
              />
            </div>
          </section>
          <section className="trip-card dispatch-card" aria-labelledby="sample-bill-title">
            <div>
              <h2 id="sample-bill-title">Receiver’s bill</h2>
            </div>
            <div><Button type="button" variant="secondary" aria-expanded={showBill} onClick={() => setShowBill(!showBill)}>View bill</Button></div>
            {showBill && (
              <div className="dispatch-field">
                <label htmlFor="dispatch-sample-bill">Bill reference</label>
                <select id="dispatch-sample-bill" value={billReference} onChange={(event) => { setBillReference(event.target.value); setError(""); }}>
                  {dispatchable.map((parcel) => <option key={parcel.reference} value={parcel.reference}>{parcel.reference} · {parcel.customerReceiver.name}</option>)}
                  <option value="DEMO-UNASSIGNED">Unassigned bill</option>
                </select>
              </div>
            )}
          </section>
        </div>
      )}

      {stage.kind === "success" && (
        <section className="trip-card dispatch-card" aria-labelledby="dispatch-success">
          <div className="dispatch-success" role="status">
            <h2 ref={heading} tabIndex={-1} id="dispatch-success">Dispatch successful</h2>
            <p className="trip-muted">OTP and bill QR verified. This parcel is marked as delivered.</p>
          </div>
          <dl className="dispatch-facts dispatch-success-facts">
            <DispatchDetail label="Parcel reference">{stage.parcel.reference}</DispatchDetail>
            <DispatchDetail label="Receiver phone">{maskPhone(stage.parcel.customerReceiver.phone)}</DispatchDetail>
            <DispatchDetail label="Dispatch stop">{stage.parcel.dropLocation}</DispatchDetail>
          </dl>
          <div className="dispatch-actions">
            <Button type="button" variant="secondary" onClick={restartDispatch}>Start another dispatch</Button>
            <Link className="onboard-value-link" to="/delivered">View delivered history</Link>
            <Link className="onboard-value-link" to="/onboard">View onboard parcels</Link>
          </div>
        </section>
      )}
    </div>
  );
}

/** Masks the phone number after the conductor has checked the full receiver details. */
function maskPhone(phone: string) {
  return `${phone.startsWith("+94") ? "+94 " : ""}••••• ${phone.slice(-4)}`;
}

/** Pairs each dispatch detail with its label. */
function DispatchDetail({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

/** Provides a touch keypad while keeping the form usable with a keyboard. */
function DispatchKeypad({ onDigit, onClear }: { onDigit: (digit: string) => void; onClear: () => void }) {
  return (
    <div className="dispatch-keypad" role="group" aria-label="Numeric keypad">
      {Array.from("1234567890", (digit) => <button key={digit} type="button" onClick={() => onDigit(digit)}>{digit}</button>)}
      <button type="button" onClick={onClear}>Clear</button>
    </div>
  );
}

/** Uses the four icon pieces from the Figma bill-scan control. */
function DispatchQrIcon() {
  return <span className="dispatch-qr-icon" aria-hidden="true"><img src={finder} alt="" /><img src={finder} alt="" /><img src={finder} alt="" /><img src={modules} alt="" /></span>;
}

/** Renders confirmed deliveries above the existing sample records. */
function CustomerDispatchHistory({ history }: { history: DispatchHistory }) {
  return (
    <section className="trip-card" aria-labelledby="customer-dispatch-history">
      <h2 id="customer-dispatch-history">Customer dispatch history</h2>
      <div className="receive-table-scroll" role="region" aria-labelledby="customer-dispatch-history" tabIndex={0}>
        <table className="receive-table dispatch-history-table" aria-labelledby="customer-dispatch-history">
          <thead><tr><th scope="col">Parcel reference</th><th scope="col">Dispatch stop</th><th scope="col">Confirmation</th><th scope="col">Handed over at</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {history.map((receipt) => (
              <tr key={receipt.reference}>
                <th scope="row">{receipt.reference}</th>
                <td>{receipt.dispatchStop}</td>
                <td>{receipt.confirmation}</td>
                <td><time dateTime={receipt.deliveredAt}>{handoverTime.format(new Date(receipt.deliveredAt))}</time></td>
                <td><StatusBadge label="Delivered" tone="green" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
