// Renders the Hub Portal password-recovery screen.
import { useState } from "react";
import { ArrowLeft, Bus, CheckCircle2, Headphones, MapPin, ShieldCheck } from "lucide-react";
import busboxLogo from "../../../../packages/ui/src/assets/busbox-logo.png";
import { hubApi } from "../services/hubApi";

interface ForgotPasswordPageProps {
  onBackToLogin: () => void;
}

// Sends a password reset email and shows its result.
export function ForgotPasswordPage({ onBackToLogin }: ForgotPasswordPageProps) {
  // Keep the email form and feedback in sync while the request runs.
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await hubApi.resetPassword(email.trim());
      setSent(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to send the reset link. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Left Red Panel */}
      <div className="hidden w-[40%] flex-col justify-between bg-[#DC2626] p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <img src={busboxLogo} alt="BusBox" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-xl font-extrabold tracking-tight">BusBox</span>
        </div>

        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Hub Management</h1>
          <p className="mt-2 text-sm text-white/85">Hub parcels, QR labels &amp; bus dispatch.</p>

          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <MapPin className="h-4 w-4 shrink-0 text-white/90" />
              <span>Receive and Verify Parcels</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <Bus className="h-4 w-4 shrink-0 text-white/90" />
              <span>Track Incoming and Outgoing Buses</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <ShieldCheck className="h-4 w-4 shrink-0 text-white/90" />
              <span>Coordinate Dispatch and Collection</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-white/75">© 2026 BusBox Hub Operations • Sri Lanka</p>
      </div>

      {/* Right White Panel */}
      <div className="relative flex flex-1 flex-col items-center justify-center bg-[#FFFFFF] px-6 py-10">
        <div className="absolute right-8 top-6">
          <span className="text-lg font-extrabold text-[#DC2626]">Hub Portal</span>
        </div>

        <div className="w-full max-w-[440px] rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-lg shadow-black/5">
          <div className="flex items-center gap-2.5">
            <img src={busboxLogo} alt="BusBox" className="h-8 w-8 rounded-lg object-contain" />
            <span className="text-base font-extrabold text-[#111827]">BusBox</span>
          </div>

          <h2 className="mt-5 text-2xl font-extrabold text-[#0F172A]">Forgot password?</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Enter your hub email address and we&apos;ll send you a reset link.
          </p>

          {sent ? (
            <div aria-live="polite" className="mt-6 rounded-xl bg-[#ECFDF5] p-4 text-sm text-[#059669]">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Reset link sent</span>
              </div>
              <p className="mt-1 text-xs">
                Check <strong>{email || "your email"}</strong> for password reset instructions.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="hub.manager@busbox.lk"
                  className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMessage && (
                <p role="alert" className="text-sm text-[#B91C1C]">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-[#B91C1C] py-3 text-sm font-bold text-white transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onBackToLogin}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </button>
        </div>

        <button
          type="button"
          className="fixed bottom-6 right-6 inline-flex items-center gap-2.5 rounded-full border border-[#FEE2E2] bg-white px-4 py-2 text-xs font-bold text-[#111827] shadow-md transition hover:bg-[#FEF2F2]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DC2626] text-white">
            <Headphones className="h-3.5 w-3.5" />
          </span>
          <span>Customer Care</span>
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
        </button>
      </div>
    </div>
  );
}
