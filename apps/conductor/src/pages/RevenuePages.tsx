// Shows delivery commission, penalties, and the transaction ledger for the current trip.
import { BackIconButton, StatusBadge } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import { DELIVERY_COMMISSION_PERCENT, type TripRevenue } from "../services/revenueService";
import "./RevenuePages.css";

const transactionTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const amountFormat = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats rupees consistently and shows the sign of a transaction when requested. */
function formatAmount(amount: number, showCreditSign = false) {
  const sign = amount < 0 ? "−" : showCreditSign && amount > 0 ? "+" : "";
  return `${sign}LKR ${amountFormat.format(Math.abs(amount))}`;
}

/** Lists the successful deliveries and their totals after demo penalties. */
export function RevenuePage({ revenue }: { revenue: TripRevenue }) {
  const navigate = useNavigate();

  return (
    <div className="revenue-page">
      <BackIconButton className="revenue-mobile-back" ariaLabel="Back to delivery history" onClick={() => navigate("/delivered")} />
      <dl className="revenue-total-list">
        <div className="trip-card"><dt>Revenue from successful deliveries</dt><dd>{formatAmount(revenue.deliveryRevenueLkr)}</dd></div>
        <div className="trip-card revenue-penalty"><dt>Missing-parcel penalties</dt><dd>{formatAmount(-revenue.penaltiesLkr)}</dd></div>
        <div className="trip-card revenue-net"><dt>Total revenue after penalties</dt><dd>{formatAmount(revenue.netRevenueLkr)}</dd></div>
      </dl>
      <section className="trip-card revenue-card" aria-labelledby="delivery-revenue-title">
        <div className="trip-card-heading">
          <div>
            <h2 id="delivery-revenue-title">Successful deliveries</h2>
            <p className="trip-muted">{DELIVERY_COMMISSION_PERCENT}% commission on delivery charges</p>
          </div>
          <Link className="onboard-value-link" to="/revenue/transactions">View transactions</Link>
        </div>
        <div className="receive-table-scroll" role="region" aria-labelledby="delivery-revenue-title" tabIndex={0}>
          <table className="receive-table revenue-table" aria-labelledby="delivery-revenue-title">
            <thead>
              <tr>
                <th scope="col">Parcel reference</th>
                <th scope="col">Delivery stop</th>
                <th scope="col">Delivery method</th>
                <th scope="col">Delivered at</th>
                <th scope="col">Revenue ({DELIVERY_COMMISSION_PERCENT}%)</th>
              </tr>
            </thead>
            <tbody>
              {revenue.deliveryCredits.map((credit) => (
                <tr key={credit.id}>
                  <th scope="row">{credit.reference}</th>
                  <td>{credit.description}</td>
                  <td>{credit.method}</td>
                  <td><time dateTime={credit.deliveredAt}>{transactionTime.format(new Date(credit.deliveredAt))}</time></td>
                  <td>{formatAmount(credit.amountLkr)}</td>
                </tr>
              ))}
              {revenue.deliveryCredits.length === 0 && <tr><td colSpan={5}>No delivery credits for this trip.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Shows the individual delivery credits and the deduction used in the same summary. */
export function RevenueTransactionsPage({ revenue }: { revenue: TripRevenue }) {
  const navigate = useNavigate();

  return (
    <div className="revenue-page">
      <BackIconButton ariaLabel="Back to revenue" onClick={() => navigate("/revenue", { replace: true })} />
      <dl className="revenue-transaction-summary" aria-label="Revenue totals">
        <div className="trip-card"><dt>Delivery revenue</dt><dd className="revenue-credit">{formatAmount(revenue.deliveryRevenueLkr)}</dd></div>
        <div className="trip-card"><dt>Missing-parcel penalties</dt><dd className="revenue-penalty">{formatAmount(revenue.penaltiesLkr)}</dd></div>
        <div className="trip-card"><dt>Net revenue</dt><dd>{formatAmount(revenue.netRevenueLkr)}</dd></div>
      </dl>

      <section className="trip-card revenue-card" aria-labelledby="transaction-history-title">
        <h2 id="transaction-history-title">Transaction history</h2>
        <p className="trip-muted">{revenue.transactions.length} entries</p>
        <div className="receive-table-scroll" role="region" aria-labelledby="transaction-history-title" tabIndex={0}>
          <table className="receive-table revenue-table revenue-transactions-table" aria-labelledby="transaction-history-title">
            <thead>
              <tr>
                <th scope="col">Date &amp; time</th>
                <th scope="col">Parcel reference</th>
                <th scope="col">Type</th>
                <th scope="col">Description</th>
                <th scope="col">Amount (LKR)</th>
              </tr>
            </thead>
            <tbody>
              {revenue.transactions.map((transaction) => {
                const isCredit = transaction.type === "Delivery credit";

                return (
                  <tr key={transaction.id}>
                    <td>{isCredit ? <time dateTime={transaction.deliveredAt}>{transactionTime.format(new Date(transaction.deliveredAt))}</time> : "—"}</td>
                    <td>{isCredit ? transaction.reference : "—"}</td>
                    <td className={isCredit ? "revenue-credit" : "revenue-penalty"}>
                      <StatusBadge label={transaction.type} tone={isCredit ? "green" : "red"} />
                    </td>
                    <td>
                      <strong>{transaction.description}</strong>
                      <span>{isCredit ? `${transaction.method} · ${DELIVERY_COMMISSION_PERCENT}% delivery revenue` : "Aggregate deduction"}</span>
                    </td>
                    <td className={isCredit ? "revenue-credit" : "revenue-penalty"}>{formatAmount(transaction.amountLkr, true)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
