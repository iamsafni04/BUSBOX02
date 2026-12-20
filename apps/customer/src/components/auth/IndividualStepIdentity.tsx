// Step 02.3 — Identity Verification form (NIC number, NIC front/back photos, and selfie).
import { useState, type ChangeEvent, type FormEvent } from "react";
import { BackIconButton } from "@busbox/ui";
import illustrationVerifiedIdentity from "../../assets/auth/illustration-verified-identity.svg";
import iconUpload from "../../assets/auth/icon-upload.svg";
import iconCamera from "../../assets/auth/icon-camera.svg";

/** Form fields collected during Step 3 (Identity verification). */
export interface IdentityVerificationData {
  nicNumber: string;
  nicFrontName: string;
  nicBackName: string;
  selfieName: string;
}

interface IndividualStepIdentityProps {
  data: IdentityVerificationData;
  onChange: (field: keyof IdentityVerificationData, value: string) => void;
  onBack: () => void;
  onNext: () => void;
}

/**
 * Renders Figma "02.3 — Identity verification" with NIC input and interactive upload tiles.
 */
export function IndividualStepIdentity({
  data,
  onChange,
  onBack,
  onNext,
}: IndividualStepIdentityProps) {
  const [error, setError] = useState("");

  // Save the selected file's name into wizard state so the user sees immediate confirmation.
  function handleFilePick(
    field: "nicFrontName" | "nicBackName" | "selfieName",
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (file) {
      onChange(field, file.name);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data.nicNumber.trim()) {
      setError("Please enter your National Identity Card (NIC) number.");
      return;
    }
    setError("");
    onNext();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
      {/* Step header + top-right verified identity 3D illustration */}
      <div className="relative flex flex-col gap-2 pr-20">
        <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
          03 . IDENTITY VERIFICATION
        </span>
        <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
          Verify your identity
        </h2>
        <p className="text-[14px] leading-[22px] text-[#6B7280]">
          NIC number &amp; photo
        </p>
        <img
          src={illustrationVerifiedIdentity}
          alt=""
          aria-hidden="true"
          className="absolute top-0 right-0 h-[64px] w-[76px] object-contain"
        />
      </div>

      {/* Form fields */}
      <div className="flex flex-col gap-4">
        {/* NIC Number input */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="nic-number" className="text-[13px] font-semibold text-[#111827]">
            NIC number
          </label>
          <input
            id="nic-number"
            type="text"
            value={data.nicNumber}
            onChange={(e) => onChange("nicNumber", e.target.value)}
            placeholder="Enter NIC number"
            className="h-[44px] w-full rounded-[10px] border border-[#E5E7EB] bg-white px-3.5 text-[14px] text-[#111827] placeholder-[#6B7280] outline-none transition-colors focus:border-[#DC2626] focus:ring-2 focus:ring-[#FEE2E2]"
          />
        </div>

        {/* NIC Front & Back upload boxes */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-[#111827]">
            National Identity Card photos
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Upload front */}
            <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]">
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                <img src={iconUpload} alt="" aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-[#111827]">
                  {data.nicFrontName || "Upload front"}
                </span>
                {data.nicFrontName ? (
                  <span className="block text-[11px] font-medium text-emerald-600">
                    Uploaded · Click to replace
                  </span>
                ) : null}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFilePick("nicFrontName", e)}
                className="hidden"
              />
            </label>

            {/* Upload back */}
            <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]">
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                <img src={iconUpload} alt="" aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-[#111827]">
                  {data.nicBackName || "Upload back"}
                </span>
                {data.nicBackName ? (
                  <span className="block text-[11px] font-medium text-emerald-600">
                    Uploaded · Click to replace
                  </span>
                ) : null}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFilePick("nicBackName", e)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Selfie upload box */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-[#111827]">
            Photo of yourself
          </span>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]">
            <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
              <img src={iconCamera} alt="" aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold text-[#111827]">
                {data.selfieName || "Upload a selfie"}
              </span>
              {data.selfieName ? (
                <span className="block text-[11px] font-medium text-emerald-600">
                  Selfie selected · Click to replace
                </span>
              ) : null}
            </span>
            <input
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => handleFilePick("selfieName", e)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : null}

      {/* Navigation row */}
      <div className="flex items-center gap-3 pt-1">
        <BackIconButton onClick={onBack} ariaLabel="Back to Personal details" />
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