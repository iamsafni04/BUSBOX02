//  Forgot Password-reset password
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackIconButton, PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { requestPasswordReset } from "../../services/authService";
import lockImg from "../../assets/auth/illustration-secure-access.svg";


type Props = {
  onCustomerCareClick?: () => void;
};

// Renders the password recovery card 
export function ForgotPasswordPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  // Tracks if the reset link has been sent.
  const [sent, setSent] = useState(false);

  // Check that an email or phone was entered, then send the reset request.
  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    try {
      await requestPasswordReset(contact);
      setError("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset request.");
      setSent(false);
    }
  }

  return (
    <AuthLayout onCustomerCareClick={onCustomerCareClick}>
      <form onSubmit={handleReset} className="space-y-6">
        <div className="relative space-y-2.5">
          <PortalLogo />
          <h2 className="text-3xl font-bold text-[#111827]">Forgot password?</h2>
          <p className="text-sm text-[#6B7280]">
            Enter the phone number or business email you use to sign in.
          </p>
          <img
            src={lockImg}
            alt=""
            className="absolute top-0 right-0 h-12 w-14 object-contain"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-contact" className="block text-xs font-semibold text-[#111827]">
            Phone number or business email
          </label>
          <input
            id="reset-contact"
            type="text"
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              setSent(false);
            }}
            placeholder="Enter phone number or business email"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        )}

        {sent && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            Reset link sent to <span className="font-bold">{contact}</span>.
          </p>
        )}

        <div className="flex items-center gap-3">
          <BackIconButton onClick={() => navigate(-1)} ariaLabel="Back to login" />
          <button
            type="submit"
            className="h-13 flex-1 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C]"
          >
            Request password reset
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}