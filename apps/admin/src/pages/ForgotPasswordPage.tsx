// Admin Forgot Password screen matching Figma 02 — Admin Forgot Password with unified BackIconButton.
import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { BackIconButton, Button, CustomerCareButton, PortalLogo } from "@busbox/ui";

interface ForgotPasswordPageProps {
  /** Navigates back to the Admin Login screen. */
  onBackToLogin: () => void;
  /** Opens the shared Customer Care modal. */
  onCustomerCare: () => void;
}

/**
 * Renders the 3-step Admin account recovery screen using the shared borderless BackIconButton.
 */
export function ForgotPasswordPage({
  onBackToLogin,
  onCustomerCare,
}: ForgotPasswordPageProps) {
  const [email, setEmail] = useState("ahamed@busbox.lk");
  const [sent, setSent] = useState(false);

  function handleSendReset(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  }

  return (
    <div className="relative flex min-h-screen bg-white">
      {/* Left Red Recovery Instructions Panel */}
      <div className="hidden w-5/12 flex-col justify-between bg-[#DC2626] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-1.5">
            <PortalLogo />
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight">
            Secure Admin Account Recovery
          </h1>
          <p className="text-sm leading-relaxed text-red-100">
            Reset your BusBox administrator password safely with verified @busbox.lk email confirmation.
          </p>

          <div className="space-y-3 pt-2 text-sm font-medium">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <Mail className="h-4 w-4 shrink-0" />
              <span>1. Enter your registered @busbox.lk email</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <KeyRound className="h-4 w-4 shrink-0" />
              <span>2. Verify with your 6-digit recovery code</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>3. Create a new strong admin password</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-red-200">© 2026 BusBox Sri Lanka · Admin Control Portal</div>
      </div>

      {/* Right Recovery Form */}
      <div className="flex flex-1 flex-col justify-between p-8 sm:p-12">
        <div className="flex justify-end">
          <span className="text-xl font-extrabold text-[#DC2626]">Admin Portal</span>
        </div>

        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <PortalLogo />

          <h2 className="mt-6 text-2xl font-extrabold text-[#111827]">Forgot password?</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Enter your registered administrator email and we&apos;ll send you a secure reset link &amp; verification code.
          </p>

          {sent ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-bold">Recovery link sent!</div>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    Check <strong>{email}</strong> for your 6-digit administrator reset code.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <BackIconButton onClick={onBackToLogin} ariaLabel="Back to Admin Login" />
                <Button variant="primary" className="flex-1 py-2.5" onClick={onBackToLogin}>
                  Return to Sign In
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendReset} className="mt-6 space-y-5">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Registered Admin Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@busbox.lk"
                  required
                  className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>

              {/* Clean Borderless BackIconButton paired with full-height Primary CTA */}
              <div className="flex items-center gap-3">
                <BackIconButton onClick={onBackToLogin} ariaLabel="Back to Admin Login" />
                <Button type="submit" variant="primary" className="h-11 flex-1">
                  Send Reset Link
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="h-6" />
      </div>

      <CustomerCareButton onClick={onCustomerCare} />
    </div>
  );
}
