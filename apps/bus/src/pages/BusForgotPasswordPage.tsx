// Forgot Password page for Bus Management allowing operators to change their Admin-issued initial password.
import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { BackIconButton, Button, CustomerCareButton, PortalLogo } from "@busbox/ui";
import { requestBusPasswordReset } from "../services/busAuth";

interface BusForgotPasswordPageProps {
  onBackToLogin: () => void;
  onCustomerCare: () => void;
}

export function BusForgotPasswordPage({
  onBackToLogin,
  onCustomerCare,
}: BusForgotPasswordPageProps) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await requestBusPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send password reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 pb-24">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <BackIconButton onClick={onBackToLogin} ariaLabel="Back to Bus Management login" />
          <PortalLogo />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold text-[#111827]">Reset Password</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Enter your Admin-issued Bus Management email to receive a password reset link.
        </p>

        {sent ? (
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Reset link sent to {email}. Check your inbox to set a new password.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-bus-email" className="text-xs font-semibold text-[#374151]">
                Operator Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="reset-bus-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@busbox.lk"
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>

            {error ? <p role="alert" className="text-xs font-semibold text-[#DC2626]">{error}</p> : null}

            <Button type="submit" variant="primary" disabled={submitting} className="w-full py-3">
              {submitting ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        )}
      </div>

      <CustomerCareButton onClick={onCustomerCare} />
    </div>
  );
}
