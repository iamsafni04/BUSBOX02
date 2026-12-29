// Reusable Sign-Up-Password & Terms shared by Individual and Corporate registration .
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { BackIconButton } from "@busbox/ui";
import illustrationSecureAccess from "../../assets/auth/illustration-secure-access.svg";
import iconCheck from "../../assets/auth/icon-check.svg";

// Password and terms checkbox values.
export interface PasswordTermsData {
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

interface SignUpStepPasswordTermsProps {
  data: PasswordTermsData;
  onChange: <K extends keyof PasswordTermsData>(
    field: K,
    value: PasswordTermsData[K]
  ) => void;
  onBack: () => void;
  onNext: () => void;
}

// Shows the password inputs and terms checkbox.
export function SignUpStepPasswordTerms({
  data,
  onChange,
  onBack,
  onNext,
}: SignUpStepPasswordTermsProps) {
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validate password rules and Terms checkbox
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (data.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (data.password !== data.confirmPassword) {
      setError("Passwords do not match. Please re-enter your password.");
      return;
    }
    if (!data.acceptedTerms) {
      setError("Please accept the BusBox Terms and Conditions to continue.");
      return;
    }
    setError("");
    onNext();
  }

  const inputClass =
    "h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
      {/* top header with heading and logo*/}
      <div className="relative flex flex-col gap-2 pr-20">
        <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
          04 . PASSWORD &amp; TERMS
        </span>
        <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
          Set your password
        </h2>
        <img
          src={illustrationSecureAccess}
          alt=""
          aria-hidden="true"
          className="absolute top-0 right-0 h-[64px] w-[76px] object-contain"
        />
      </div>

      {/* Password and confirm password inputs */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-password" className="text-[13px] font-semibold text-[#111827]">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              value={data.password}
              onChange={(e) => onChange("password", e.target.value)}
              placeholder="Enter a password"
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-confirm-password" className="text-[13px] font-semibold text-[#111827]">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="signup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              value={data.confirmPassword}
              onChange={(e) => onChange("confirmPassword", e.target.value)}
              placeholder="Re-enter your password"
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4.5 w-4.5" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Terms & Conditions checkbox */}
        <button
          type="button"
          onClick={() => onChange("acceptedTerms", !data.acceptedTerms)}
          className="flex cursor-pointer items-center gap-2.5 pt-1 text-left select-none"
        >
          <span
            className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
              data.acceptedTerms
                ? "border-[#DC2626] bg-[#DC2626]"
                : "border-[#DC2626] bg-white"
            }`}
          >
            {data.acceptedTerms ? (
              <img
                src={iconCheck}
                alt=""
                aria-hidden="true"
                className="h-[11px] w-[11px]"
              />
            ) : null}
          </span>
          <span className="text-[13px] font-medium text-[#111827]">
            I accept the BusBox Terms and Conditions.
          </span>
        </button>
      </div>

      {error ? (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : null}

      {/* Navigation row */}
      <div className="flex items-center gap-3 pt-1">
        <BackIconButton onClick={onBack} ariaLabel="Go back" />
        <button
          type="submit"
          className="flex h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#DC2626] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
        >
          Next
        </button>
      </div>
    </form>
  );
}