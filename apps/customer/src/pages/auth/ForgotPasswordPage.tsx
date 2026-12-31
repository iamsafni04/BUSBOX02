// Forgot Password page: lets customers reset their password using a Sri Lankan phone number (+94) or business email.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackIconButton, PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import {
  requestPasswordReset,
  type PasswordResetResult,
} from "../../services/authService";
import lockImg from "../../assets/auth/illustration-secure-access.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

type RecoveryMethod = "phone" | "email";

// Renders the password recovery card with a permanent +94 phone input or business email option.
export function ForgotPasswordPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const [method, setMethod] = useState<RecoveryMethod>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentResult, setSentResult] = useState<PasswordResetResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Switch between Phone number (+94) and Business email recovery tabs.
  function handleMethodChange(nextMethod: RecoveryMethod) {
    setMethod(nextMethod);
    setError("");
    setSentResult(null);
  }

  // Validate the phone number or business email, then send the password reset request.
  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    const rawValue = method === "phone" ? phone : email;

    setError("");
    setSentResult(null);
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(rawValue, method);
      setSentResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout onCustomerCareClick={onCustomerCareClick}>
      <form onSubmit={handleReset} className="space-y-6">
        <div className="relative space-y-2.5">
          <PortalLogo />
          <h2 className="text-3xl font-bold text-[#111827]">Forgot password?</h2>
          <p className="text-sm text-[#6B7280]">
            Choose your registered phone number or business email to reset your password.
          </p>
          <img
            src={lockImg}
            alt=""
            className="absolute top-0 right-0 h-12 w-14 object-contain"
          />
        </div>

        {/* Toggle between Phone number (+94) and Business email */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1">
          <button
            type="button"
            onClick={() => handleMethodChange("phone")}
            className={`h-9 cursor-pointer rounded-lg text-xs font-semibold transition ${
              method === "phone"
                ? "bg-[#DC2626] text-white shadow-xs"
                : "text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            Phone number
          </button>
          <button
            type="button"
            onClick={() => handleMethodChange("email")}
            className={`h-9 cursor-pointer rounded-lg text-xs font-semibold transition ${
              method === "email"
                ? "bg-[#DC2626] text-white shadow-xs"
                : "text-[#6B7280] hover:text-[#111827]"
            }`}
          >
            Business email
          </button>
        </div>

        {method === "phone" ? (
          <div className="space-y-1.5">
            <label htmlFor="reset-phone" className="block text-xs font-semibold text-[#111827]">
              Phone number
            </label>
            <div className="flex h-11 items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 focus-within:border-[#DC2626]">
              <span className="text-sm font-medium text-[#111827] select-none">+94</span>
              <span className="h-5 w-px bg-[#E5E7EB]" />
              <input
                id="reset-phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setSentResult(null);
                }}
                placeholder="7X XXX XXXX"
                className="w-full bg-transparent text-sm text-[#111827] placeholder-[#6B7280] outline-none"
              />
            </div>
            <p className="text-[11px] text-[#6B7280]">
              Enter 9 digits after +94 (e.g. 77 123 4567) or 10 digits starting with 0.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-semibold text-[#111827]">
              Business email
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSentResult(null);
              }}
              placeholder="name@company.lk"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]"
            />
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        )}

        {sentResult && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            {sentResult.channel === "sms" ? (
              <>
                Password reset code sent via SMS to{" "}
                <span className="font-bold">{sentResult.destination}</span>.
              </>
            ) : (
              <>
                Reset link sent to{" "}
                <span className="font-bold">{sentResult.destination}</span>.
              </>
            )}
          </p>
        )}

        <div className="flex items-center gap-3">
          <BackIconButton onClick={() => navigate(-1)} ariaLabel="Back to login" />
          <button
            type="submit"
            disabled={submitting}
            className="h-13 flex-1 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Request password reset"}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}