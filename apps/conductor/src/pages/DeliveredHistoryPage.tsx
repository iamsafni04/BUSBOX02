// Shows the assigned trip's completed deliveries and recorded earnings.
import { BackIconButton } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import type { DeliveredParcel } from "../services/deliveryHistoryService";
import "./DeliveredHistoryPage.css";

const deliveryTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const revenueFormat = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
            <p className="trip-muted">Delivered parcels &amp; demo earnings</p>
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
