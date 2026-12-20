// Step 02.2 — Personal Details form for Individual Customer Sign-Up.
import { useState, type FormEvent } from "react";
import { BackIconButton } from "@busbox/ui";
import illustrationAccount from "../../assets/auth/illustration-account.svg";

/** Form fields collected during Step 2 (Personal details). */
export interface PersonalDetailsData {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  town: string;
  postalCode: string;
  district: string;
  province: string;
}

interface IndividualStepPersonalDetailsProps {
  /** Current saved values so going Back preserves what the user typed. */
  data: PersonalDetailsData;
  /** Updates a single field in parent wizard state. */
  onChange: (field: keyof PersonalDetailsData, value: string) => void;
  /** Moves back to Step 1 (Account type). */
  onBack: () => void;
  /** Advances to Step 3 (Identity verification) after validation. */
  onNext: () => void;
}

/**
 * Renders Figma "02.2 — Personal details" inside the 600px signup card.
 */
export function IndividualStepPersonalDetails({
  data,
  onChange,
  onBack,
  onNext,
}: IndividualStepPersonalDetailsProps) {
  const [error, setError] = useState("");

  // Require the key contact fields before moving to Step 3.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data.firstName.trim() || !data.lastName.trim() || !data.phone.trim()) {
      setError("Please enter your first name, last name, and phone number.");
      return;
    }
    setError("");
    onNext();
  }

  const inputClass =
    "h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
      {/* Step header + top-right 3D account card illustration */}
      <div className="relative flex flex-col gap-2 pr-20">
        <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
          02 . PERSONAL DETAILS
        </span>
        <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
          Tell us about yourself
        </h2>
        <p className="text-[14px] leading-[22px] text-[#6B7280]">
          Your contact &amp; address
        </p>
        <img
          src={illustrationAccount}
          alt=""
          aria-hidden="true"
          className="absolute top-0 right-0 h-[64px] w-[76px] object-contain"
        />
      </div>

      {/* Form inputs matching Figma grid */}
      <div className="flex flex-col gap-3.5">
        {/* Row 1: First name + Last name */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="first-name" className="text-[13px] font-semibold text-[#111827]">
              First name
            </label>
            <input
              id="first-name"
              type="text"
              value={data.firstName}
              onChange={(e) => onChange("firstName", e.target.value)}
              placeholder="Enter first name"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="last-name" className="text-[13px] font-semibold text-[#111827]">
              Last name
            </label>
            <input
              id="last-name"
              type="text"
              value={data.lastName}
              onChange={(e) => onChange("lastName", e.target.value)}
              placeholder="Enter last name"
              className={inputClass}
            />
          </div>
        </div>

        {/* Row 2: Sri Lankan +94 Phone number */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-phone" className="text-[13px] font-semibold text-[#111827]">
            Phone number
          </label>
          <div className="flex h-[44px] w-full items-center gap-3 rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 transition-colors focus-within:border-[#DC2626] focus-within:ring-2 focus-within:ring-[#FEE2E2]">
            <span className="text-[14px] text-[#111827] select-none">+94</span>
            <span className="h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />
            <input
              id="signup-phone"
              type="tel"
              value={data.phone}
              onChange={(e) => onChange("phone", e.target.value)}
              placeholder="7X XXX XXXX"
              className="w-full bg-transparent text-[14px] text-[#111827] placeholder-[#6B7280] outline-none"
            />
          </div>
        </div>

        {/* Row 3: Street address */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-address" className="text-[13px] font-semibold text-[#111827]">
            Address
          </label>
          <input
            id="signup-address"
            type="text"
            value={data.address}
            onChange={(e) => onChange("address", e.target.value)}
            placeholder="House number and street"
            className={inputClass}
          />
        </div>

        {/* Row 4: Town + Postal code */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-town" className="text-[13px] font-semibold text-[#111827]">
              Town
            </label>
            <input
              id="signup-town"
              type="text"
              value={data.town}
              onChange={(e) => onChange("town", e.target.value)}
              placeholder="Enter town"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-postal" className="text-[13px] font-semibold text-[#111827]">
              Postal code
            </label>
            <input
              id="signup-postal"
              type="text"
              value={data.postalCode}
              onChange={(e) => onChange("postalCode", e.target.value)}
              placeholder="Enter postal code"
              className={inputClass}
            />
          </div>
        </div>

        {/* Row 5: District + Province */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-district" className="text-[13px] font-semibold text-[#111827]">
              District
            </label>
            <input
              id="signup-district"
              type="text"
              value={data.district}
              onChange={(e) => onChange("district", e.target.value)}
              placeholder="Enter district"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-province" className="text-[13px] font-semibold text-[#111827]">
              Province
            </label>
            <input
              id="signup-province"
              type="text"
              value={data.province}
              onChange={(e) => onChange("province", e.target.value)}
              placeholder="Enter province"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : null}

      {/* Navigation row: unified Back arrow + full-width Next button */}
      <div className="flex items-center gap-3 pt-1">
        <BackIconButton onClick={onBack} ariaLabel="Back to Account type" />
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