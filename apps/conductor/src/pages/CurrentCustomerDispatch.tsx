// Confirm roadside deliveries with the receiver's code, never a locally generated OTP.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@busbox/ui";
import { Link, useSearchParams } from "react-router-dom";
import type { ConductorSession } from "../services/conductorAuth";
import { confirmDelivery, reviewDelivery, type DeliveryReview } from "../services/verifiedDelivery";
import "./DispatchByCustomerPage.css";

/** Prevent duplicate submissions and discard stale responses after navigation. */
export function CurrentCustomerDispatch({ session }: { session: ConductorSession }) {
  const [params, setParams] = useSearchParams();
  const [scan, setScan] = useState(false);
  const [review, setReview] = useState<DeliveryReview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<"delivered" | "unknown" | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  // Header shortcuts cannot interrupt a confirmation or clear an uncertain result.
  useEffect(() => {
    if (!params.has("scan") && !params.has("start")) return;
    if (!pending.current && !outcome) {
      setScan(params.get("scan") === "1");
      setReview(null);
      setError("");
    }
    setParams({}, { replace: true });
  }, [params, setParams, outcome]);

  /** Clear sensitive input immediately; do not save codes or bill tokens in storage. */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || outcome) return;
    const value = String(new FormData(event.currentTarget).get("entry") ?? "").trim();
    event.currentTarget.reset();
    if (!value || (review && !/^\d{6}$/.test(value))) {
      setError(review ? "Enter six digits." : "Enter a reference or scan a bill.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      if (!review) {
        const found = await reviewDelivery(session, value, scan, controller.signal);
        if (found) setReview(found);
        else setError("Not eligible for roadside delivery. Check the assigned trip and destination.");
      } else if (await confirmDelivery(session, review, value, controller.signal)) {
        setOutcome("delivered");
      } else {
        setReview(null);
        setError("Code rejected. Check the reference again before requesting another code.");
      }
    } catch {
      if (controller.signal.aborted) return;
      if (review) setOutcome("unknown");
      else setError("Receiver verification unavailable. Check the reference and shared API. Do not hand over the parcel.");
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }

  return <div className="dispatch-page">
    <section className="trip-card dispatch-card">
      <h2>{outcome ? "Delivery result" : review ? "Verify receiver" : "Find a customer parcel"}</h2>
      {outcome ? <>
        {outcome === "delivered"
          ? <p role="status">Delivery confirmed for {review?.reference}.</p>
          : <p role="alert">Delivery of {review?.reference} is unconfirmed. Do not hand over or retry until hub staff check custody.</p>}
        {outcome === "delivered" && <Button onClick={() => { setReview(null); setOutcome(null); }}>Next parcel</Button>}
      </> : <form className="dispatch-card" onSubmit={submit} key={review?.key ?? String(scan)}>
        {review && <>
          <dl className="dispatch-receiver-fields">
            <div><dt>Reference</dt><dd>{review.reference}</dd></div>
            <div><dt>Receiver</dt><dd>{review.receiver} · {review.phone}</dd></div>
            <div><dt>Drop location</dt><dd>{review.stop}</dd></div>
          </dl>
          <p>Check the receiver and stop. Hand over only after delivery is confirmed.</p>
        </>}
        <div className="dispatch-field">
          <label htmlFor="dispatch-entry">{review ? "Six-digit receiver OTP" : scan ? "Scan bill with a QR reader" : "Parcel reference"}</label>
          <input id="dispatch-entry" name="entry" required autoFocus autoComplete="off" disabled={busy}
            type={review || scan ? "password" : "text"} inputMode={review ? "numeric" : "text"}
            pattern={review ? "[0-9]{6}" : undefined} maxLength={review ? 6 : 4096} />
        </div>
        {error && <p role="alert" className="recovery-error">{error}</p>}
        <div className="dispatch-actions">
          <Button type="submit" disabled={busy}>{busy ? "Checking…" : review ? "Verify OTP and confirm delivery" : "Check receiver"}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => {
            setError("");
            if (review) setReview(null);
            else setScan(!scan);
          }}>{review ? "Cancel" : scan ? "Enter reference" : "Scan bill QR"}</Button>
        </div>
      </form>}
      {!busy && <Link className="onboard-value-link" to="/onboard">View onboard parcels</Link>}
    </section>
  </div>;
}
