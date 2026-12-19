// Screen 01.3 — Forgot Password: lets customers request a password reset via phone or email.
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { BackIconButton, PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import illustrationSecureAccess from "../../assets/auth/illustration-secure-access.svg";

interface ForgotPasswordPageProps {
  onCustomerCareClick?: () => void;
}

/**
 * Password recovery screen matching Figma "01.3 — Forgot Password".
 * Uses the unified borderless BackIconButton from @busbox/ui.
 */
export function ForgotPasswordPage({ onCustomerCareClick }: ForgotPasswordPageProps) {
  const navigate = useNavigate();

  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contact.trim()) {
      setError("Please enter your phone number or business email.");
      setSubmitted(false);
      return;
    }
    setError("");
    setSubmitted(true);
  }

  return (
    <AuthLayout onCustomerCareClick={onCustomerCareClick}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Header with logo, title, subtitle, and top-right 3D padlock illustration */}
        <div className="relative flex flex-col gap-2.5">
          <PortalLogo />
          <h2 className="text-[30px] leading-tight font-bold text-[#111827]">
            Forgot password?
          </h2>
          <p className="text-[14px] leading-[22px] text-[#6B7280]">
            Enter the phone number or business email you use to sign in.
          </p>
          <img
            src={illustrationSecureAccess}
            alt=""
            aria-hidden="true"
            className="absolute top-0 right-0 h-[47px] w-[56px] object-contain"
          />
        </div>

        {/* Single contact input */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="recovery-contact"
            className="text-[13px] leading-[18px] font-semibold text-[#111827]"
          >
            Phone number or business email
          </label>
          <input
            id="recovery-contact"
            type="text"
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              setSubmitted(false);
            }}
            placeholder="Enter phone number or business email"
            className="h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]"
          />
        </div>

        {error ? (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        ) : null}

        {submitted ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            Password reset instructions have been sent to{" "}
            <span className="font-bold">{contact}</span>.
          </p>
        ) : null}

        {/* Unified @busbox/ui BackIconButton + primary red reset button */}
        <div className="flex items-center gap-3">
          <BackIconButton
            onClick={() => navigate(-1)}
            ariaLabel="Back to login"
          />
          <button
            type="submit"
            className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#DC2626] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            Request password reset
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}