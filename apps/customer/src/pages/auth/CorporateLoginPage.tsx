// Screen 01.2 — Corporate Business Login: phone or business email sign-in for B2B customers.
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthCardFooter } from "../../components/auth/AuthCardFooter";
import illustrationBusinessLg from "../../assets/auth/illustration-business-account-lg.svg";
import iconCheck from "../../assets/auth/icon-check.svg";
import iconArrowLeftRed from "../../assets/auth/icon-arrow-left-red.svg";

interface CorporateLoginPageProps {
  onCustomerCareClick?: () => void;
}

/**
 * Corporate B2B login screen matching Figma "01.2 — Corporate Business Login".
 */
export function CorporateLoginPage({ onCustomerCareClick }: CorporateLoginPageProps) {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError("Please enter your phone number or business email and password.");
      return;
    }
    setError("");
    navigate("/dashboard");
  }

  return (
    <AuthLayout
      heroTitle="Send & Track B2B Parcels Across Sri Lanka"
      onCustomerCareClick={onCustomerCareClick}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        {/* Header with logo, title, subtitle, and top-right 3D business illustration */}
        <div className="relative flex flex-col gap-3">
          <PortalLogo />
          <h2 className="text-[30px] leading-tight font-bold text-[#111827]">
            Corporate business login
          </h2>
          <p className="text-[14px] leading-[22px] text-[#6B7280]">
            Sign in with your phone number or business email.
          </p>
          <img
            src={illustrationBusinessLg}
            alt=""
            aria-hidden="true"
            className="absolute top-0 right-0 h-[47px] w-[56px] object-contain"
          />
        </div>

        {/* Form fields */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="corporate-identifier"
              className="text-[13px] leading-[18px] font-semibold text-[#111827]"
            >
              Phone number or email
            </label>
            <input
              id="corporate-identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter phone number or business email"
              className="h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="corporate-password"
              className="text-[13px] leading-[18px] font-semibold text-[#111827]"
            >
              Password
            </label>
            <input
              id="corporate-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]"
            />
          </div>
        </div>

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