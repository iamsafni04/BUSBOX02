// Screen 01.1 — Individual Login: phone-number sign-in flow for individual BusBox customers.
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthCardFooter } from "../../components/auth/AuthCardFooter";
import illustrationPhoneVerification from "../../assets/auth/illustration-phone-verification.svg";
import iconCheck from "../../assets/auth/icon-check.svg";
import iconArrowLeftRed from "../../assets/auth/icon-arrow-left-red.svg";

interface IndividualLoginPageProps {
  onCustomerCareClick?: () => void;
}

/**
 * Individual customer login screen matching Figma "01.1 — Individual Login".
 */
export function IndividualLoginPage({ onCustomerCareClick }: IndividualLoginPageProps) {
  const navigate = useNavigate();

  // Controlled form state for phone number, password, remember-me toggle, and validation error.
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");

  // Validate inputs locally (Phase 2 will call the backend login API here).
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone.trim() || !password.trim()) {
      setError("Please enter both your phone number and password.");
      return;
    }
    setError("");
    navigate("/dashboard");
  }

  return (
    <AuthLayout onCustomerCareClick={onCustomerCareClick}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        {/* Header with logo, title, subtitle, and top-right 3D phone illustration */}
        <div className="relative flex flex-col gap-3">
          <PortalLogo />
          <h2 className="text-[30px] leading-tight font-bold text-[#111827]">
            Individual login
          </h2>
          <p className="text-[14px] leading-[22px] text-[#6B7280]">
            Sign in with your registered phone number.
          </p>
          <img
            src={illustrationPhoneVerification}
            alt=""
            aria-hidden="true"
            className="absolute top-0 right-0 h-[47px] w-[56px] object-contain"
          />
        </div>

        {/* Form fields */}
        <div className="flex flex-col gap-4">
          {/* Sri Lankan +94 phone input */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="individual-phone"
              className="text-[13px] leading-[18px] font-semibold text-[#111827]"
            >
              Phone number
            </label>
            <div className="flex h-[44px] w-full items-center gap-3 rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 transition-colors focus-within:border-[#DC2626] focus-within:ring-2 focus-within:ring-[#FEE2E2]">
              <span className="text-[14px] font-normal text-[#111827] select-none">
                +94
              </span>
              <span className="h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />
              <input
                id="individual-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="7X XXX XXXX"
                className="w-full bg-transparent text-[14px] text-[#111827] placeholder-[#6B7280] outline-none"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="individual-password"
              className="text-[13px] leading-[18px] font-semibold text-[#111827]"
            >
              Password
            </label>
            <input
              id="individual-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]"
            />
          </div>
        </div>

        {/* Validation feedback when fields are empty */}
        {error ? (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        ) : null}

        {/* Remember me + Forgot password row */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setRememberMe((prev) => !prev)}
            className="flex cursor-pointer items-center gap-2 select-none"
          >
            <span
              className={`flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-colors ${
                rememberMe
                  ? "border-[#DC2626] bg-[#DC2626]"
                  : "border-[#D1D5DB] bg-white"
              }`}
            >
              {rememberMe ? (
                <img
                  src={iconCheck}
                  alt=""
                  aria-hidden="true"
                  className="h-[11px] w-[11px]"
                />
              ) : null}
            </span>
            <span className="text-[13px] font-medium text-[#111827]">
              Remember me
            </span>
          </button>

          <Link
            to="/forgot-password"
            className="text-[13px] font-semibold text-[#DC2626] hover:text-[#B91C1C] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {/* Action buttons: Back to account choice + Sign in */}
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            aria-label="Change account type"
            title="Change account type"
            className="flex h-[52px] w-[48px] shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] transition-colors hover:border-[#DC2626]"
          >
            <img
              src={iconArrowLeftRed}
              alt=""
              aria-hidden="true"
              className="h-5 w-5"
            />
          </Link>

          <button
            type="submit"
            className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#DC2626] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            Sign in
          </button>
        </div>

        <AuthCardFooter />
      </form>
    </AuthLayout>
  );
}