// Booking step 4: card payment form, summary card, and success/failed screens.
import { useState } from "react";
import { CreditCard } from "lucide-react";
import { BackIconButton } from "@busbox/ui";
import paymentImg from "../../assets/booking/illustration-payment.svg";
import successImg from "../../assets/booking/illustration-payment-success.svg";
import failedImg from "../../assets/booking/illustration-payment-failed.svg";

type Props = {
  originLabel: string;
  destinationLabel: string;
  baseFee: number;
  serviceFee: number;
  totalLkr: number;
  onBack: () => void;
  onPaymentConfirmed: () => Promise<string>;
  onViewConfirmation: (bookingId: string) => void;
};

// Shows the payment form and switches to success or failed view after paying.
export function BookingStepPayment({
  originLabel,
  destinationLabel,
  baseFee,
  serviceFee,
  totalLkr,
  onBack,
  onPaymentConfirmed,
  onViewConfirmation,
}: Props) {
  // Tracks whether to show the form, success message, or failed message.
  const [status, setStatus] = useState<"form" | "success" | "failed">("form");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState("");

  // Save the booking once payment passes.
  async function finalizeBooking() {
    setSubmitting(true);
    setError("");
    try {
      const bookingId = await onPaymentConfirmed();
      setCreatedBookingId(bookingId);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete booking.");
    } finally {
      setSubmitting(false);
    }
  }

  // Check card fields (card numbers starting with 0000 trigger a demo payment failure).
  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!cardName.trim() || !cardNumber.trim()) {
      setError("Please enter the cardholder name and card number.");
      return;
    }
    setError("");
    if (cardNumber.replace(/\s/g, "").startsWith("0000")) {
      setStatus("failed");
      return;
    }
    await finalizeBooking();
  }

  const inputStyle =
    "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {/* Left card: payment form or result screen */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          {status === "form" && (
            <form id="booking-payment-form" onSubmit={handlePay} className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827]">Payment method</h2>
                <img src={paymentImg} alt="" className="h-9 w-11 object-contain" />
              </div>

              {/* Card payment header */}
              <div className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#DC2626]">
                    <CreditCard className="h-4 w-4" />
                    <span>Card</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Pay online by credit or debit card.
                  </p>
                </div>
                <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-[#DC2626]">
                  <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                </span>
              </div>

              {/* Cardholder, card number, expiry, and CVV inputs */}
              <div className="space-y-4 border-t border-[#F3F4F6] pt-4">
                <h3 className="text-sm font-bold text-[#111827]">Card details</h3>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111827]">
                    Name on card
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Enter the name as shown on the card"
                    className={inputStyle}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111827]">
                    Card number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="1234 5678 9012 3456"
                    className={inputStyle}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Expiry date
                    </label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="MM / YY"
                      className={inputStyle}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Security code (CVV)
                    </label>
                    <input
                      type="password"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      placeholder="3 or 4 digits"
                      className={inputStyle}
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}
            </form>
          )}

          {status === "success" && (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                <img src={successImg} alt="Success" className="h-10 w-10 object-contain" />
              </div>
              <h2 className="mt-4 text-2xl font-extrabold text-[#111827]">
                Payment successful
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Booking {createdBookingId} confirmed • Ready to ship
              </p>

              <div className="mt-6 flex w-full max-w-sm items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-left">
                <div>
                  <p className="text-[11px] text-[#6B7280]">Payment method</p>
                  <p className="text-sm font-bold text-[#111827]">Card</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#6B7280]">Amount paid</p>
                  <p className="text-sm font-bold text-[#111827]">
                    LKR {totalLkr.toLocaleString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onViewConfirmation(createdBookingId)}
                className="mt-6 h-11 cursor-pointer rounded-xl bg-[#DC2626] px-6 text-sm font-semibold text-white hover:bg-[#B91C1C]"
              >
                View booking confirmation
              </button>
            </div>
          )}

          {status === "failed" && (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FEF2F2]">
                <img src={failedImg} alt="Failed" className="h-10 w-10 object-contain" />
              </div>
              <h2 className="mt-4 text-2xl font-extrabold text-[#111827]">
                Payment unsuccessful
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Payment failed • Retry or switch method
              </p>

              <div className="mt-6 flex w-full max-w-sm items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-left">
                <div>
                  <p className="text-[11px] text-[#6B7280]">Payment method</p>
                  <p className="text-sm font-bold text-[#111827]">Card</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#6B7280]">Amount due</p>
                  <p className="text-sm font-bold text-[#111827]">
                    LKR {totalLkr.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setStatus("form")}
                  className="h-11 cursor-pointer rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 text-sm font-semibold text-[#DC2626] hover:bg-red-100"
                >
                  Change payment method
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={finalizeBooking}
                  className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-6 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  {submitting ? "Processing..." : "Retry payment"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right card: booking summary and total price */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">Booking summary</h3>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs">
            <div>
              <p className="text-[11px] text-[#6B7280]">Origin</p>
              <p className="mt-0.5 font-bold text-[#111827]">{originLabel}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#6B7280]">Destination</p>
              <p className="mt-0.5 font-bold text-[#111827]">{destinationLabel}</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Route &amp; Weight Charges</span>
              <span className="font-semibold text-[#111827]">
                LKR {baseFee.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between border-b border-[#F3F4F6] pb-3">
              <span className="text-[#6B7280]">Service &amp; Hub Handling</span>
              <span className="font-semibold text-[#111827]">
                LKR {serviceFee.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-bold text-[#111827]">Total Charges</span>
              <span className="text-xl font-extrabold text-[#DC2626]">
                LKR {totalLkr.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Back and Pay buttons (shown only on the card form) */}
      {status === "form" && (
        <div className="flex items-center justify-between pt-1">
          <BackIconButton onClick={onBack} ariaLabel="Back to parcel specifications" />
          <button
            type="submit"
            form="booking-payment-form"
            disabled={submitting}
            className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-8 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {submitting ? "Processing..." : `Pay LKR ${totalLkr.toLocaleString()}`}
          </button>
        </div>
      )}
    </div>
  );
}
