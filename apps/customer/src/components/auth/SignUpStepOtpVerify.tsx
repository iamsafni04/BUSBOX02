// Reusable Sign-Up (6-digit OTP verification) shared by Individual and Corporate
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { BackIconButton } from "@busbox/ui";
import illustrationPhoneVerification from "../../assets/auth/illustration-phone-verification.svg";

// Inputs so Individual (SMS) and Corporate (Email) can set their own title and icon.
interface SignUpStepOtpVerifyProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  illustration?: string;
  onBack: () => void;
  onVerify: (code: string) => void;
}

//  6 auto-moving OTP digitbox and submit verficatin code
export function SignUpStepOtpVerify({
  eyebrow = "05 . PHONE VERIFICATION",
  title = "Verify your phone number",
  subtitle = "Enter 6-digit SMS code",
  illustration = illustrationPhoneVerification,
  onBack,
  onVerify,
}: SignUpStepOtpVerifyProps) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState("");

  // Keep references to the 6 boxes so typing jumps to the next box.
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Save one number in the box and move to the next box.
  function handleDigitChange(index: number, rawValue: string) {
    const cleanDigit = rawValue.replace(/\D/g, "").slice(-1);
    const updated = [...digits];
    updated[index] = cleanDigit;
    setDigits(updated);
    setError("");

    if (cleanDigit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  // Jump back to the previous box when pressing Backspace on an empty box.
  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  // Make sure all 6 digits are entered before verifying.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length < 6) {
      setError("Please enter all 6 digits of your verification code.");
      return;
    }
    setError("");
    onVerify(code);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
      {/* top header with logo and heading*/}
      <div className="relative flex flex-col gap-2 pr-20">
        <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
          {eyebrow}
        </span>
        <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
          {title}
        </h2>
        <p className="text-[14px] leading-[22px] text-[#6B7280]">{subtitle}</p>
        <img
          src={illustration}
          alt=""
          aria-hidden="true"
          className="absolute top-0 right-0 h-[64px] w-[76px] object-contain"
        />
      </div>

      {/* Six-digit numeric OTP input boxes */}
      <div className="flex flex-col gap-3.5">
        <span className="text-[13px] font-semibold text-[#111827]">
          Verification code
        </span>
        <div className="grid grid-cols-6 gap-2.5">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              placeholder="–"
              aria-label={`Verification digit ${index + 1}`}
              className="h-[58px] w-full rounded-[9px] border border-[#E5E7EB] bg-[#F9FAFB] text-center text-[22px] font-semibold text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:bg-white focus:ring-2 focus:ring-[#FEE2E2]"
            />
          ))}
        </div>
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
          Verify code
        </button>
      </div>
    </form>
  );
}