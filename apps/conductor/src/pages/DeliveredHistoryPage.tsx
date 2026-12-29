// Shows the assigned trip's completed deliveries and recorded earnings.
import { useEffect, useState } from "react";
import { BackIconButton, Button } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import { loadDelivered, type DeliveredParcel } from "../services/deliveryHistoryService";
import type { ConductorSession } from "../services/conductorAuth";
import "./DeliveredHistoryPage.css";

const deliveryTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const revenueFormat = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Reload the current trip after handover, without substituting example records. */
export function CurrentDeliveries({ session }: { session: ConductorSession }) {
  const [rows, setRows] = useState<DeliveredParcel[] | null | "error">();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadDelivered(session, controller.signal).then(
      data => { if (!controller.signal.aborted) setRows(data); },
      () => { if (!controller.signal.aborted) setRows("error"); },
    );
    return () => controller.abort();
  }, [session, revision]);
  return <>
    <div className="trip-card trip-card-heading">
      {rows === "error" ? <p role="alert">Delivery history unavailable. Check the shared API and trip access.</p>
        : <p role="status">{rows === undefined ? "Loading deliveries…" : rows === null ? "No assigned trip." : "Current trip"}</p>}
      <Button disabled={rows === undefined} variant="outline" onClick={() => { setRows(undefined); setRevision(n => n + 1); }}>
        {rows === "error" ? "Retry" : "Refresh"}</Button>
    </div>
    {Array.isArray(rows) && <DeliveredHistoryPage deliveries={rows} />}
  </>;
}

/** Lists only completed deliveries, including the recipient, stop, and handover time. */
export function DeliveredHistoryPage({ deliveries }: { deliveries: DeliveredParcel[] }) {
  const navigate = useNavigate();

  return (
    <div className="delivery-history-page">
      <BackIconButton className="delivery-mobile-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <section className="trip-card" aria-labelledby="delivery-history-title">
        <div className="trip-card-heading">
          <div>
            <h2 id="delivery-history-title">Delivery history</h2>
            <p className="trip-muted">Delivered parcels &amp; earnings</p>
          </div>
          <Link className="onboard-value-link" to="/revenue">View revenue</Link>
        </div>
        <div className="receive-table-scroll" role="region" aria-labelledby="delivery-history-title" tabIndex={0}>
          <table className="receive-table delivery-history-table" aria-labelledby="delivery-history-title">
            <thead>
              <tr>
                <th scope="col">Parcel reference</th>
                <th scope="col">Recipient</th>
                <th scope="col">Delivery stop</th>
                <th scope="col">Delivery method</th>
                <th scope="col">Delivered at</th>
                <th scope="col">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((delivery) => (
                <tr key={delivery.reference}>
                  <th scope="row">{delivery.reference}</th>
                  <td>{delivery.receiverName}</td>
                  <td>{delivery.deliveryStop}</td>
                  <td>{delivery.method}</td>
                  <td><time dateTime={delivery.deliveredAt}>{deliveryTime.format(new Date(delivery.deliveredAt))}</time></td>
                  <td>LKR {revenueFormat.format(delivery.revenueLkr)}</td>
                </tr>
              ))}
              {deliveries.length === 0 && <tr><td colSpan={6}>No deliveries have been completed for this trip.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
