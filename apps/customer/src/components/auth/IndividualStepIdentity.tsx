// Individual sign-up step 3: NIC number and live camera photos.
import { useState, type FormEvent } from "react";
import { BackIconButton } from "@busbox/ui";
import { SelfieCameraModal, type CameraCaptureMode } from "./SelfieCameraModal";
import illustrationVerifiedIdentity from "../../assets/auth/illustration-verified-identity.svg";
import iconCamera from "../../assets/auth/icon-camera.svg";

// Form fields for identity verification.
export interface IdentityVerificationData {
  nicNumber: string;
  nicFrontName: string;
  nicBackName: string;
  selfieName: string;
  nicFrontFile?: File | null;
  nicBackFile?: File | null;
  selfieFile?: File | null;
}

interface IndividualStepIdentityProps {
  data: IdentityVerificationData;
  onChange: (
    field: "nicNumber" | "nicFrontName" | "nicBackName" | "selfieName",
    value: string
  ) => void;
  onFileChange: (
    field: "nicFrontFile" | "nicBackFile" | "selfieFile",
    file: File | null
  ) => void;
  onBack: () => void;
  onNext: () => void;
}

// Shows the NIC input and live camera buttons for NIC front, NIC back, and selfie.
export function IndividualStepIdentity({
  data,
  onChange,
  onFileChange,
  onBack,
  onNext,
}: IndividualStepIdentityProps) {
  const [error, setError] = useState("");
  // Stores which camera popup is open (or null when closed).
  const [cameraMode, setCameraMode] = useState<CameraCaptureMode | null>(null);

  // Save both the photo name and real JPEG file after taking a picture.
  function handleCameraConfirm(fileName: string, file: File | null) {
    if (cameraMode === "nic-front") {
      onChange("nicFrontName", fileName);
      onFileChange("nicFrontFile", file);
    } else if (cameraMode === "nic-back") {
      onChange("nicBackName", fileName);
      onFileChange("nicBackFile", file);
    } else if (cameraMode === "selfie") {
      onChange("selfieName", fileName);
      onFileChange("selfieFile", file);
    }
    setCameraMode(null);
  }

  // Make sure the NIC number is filled in before going next.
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
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        {/* Step title and icon */}
        <div className="relative flex flex-col gap-2 pr-20">
          <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
            03 . IDENTITY VERIFICATION
          </span>
          <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
            Verify your identity
          </h2>
          <p className="text-[14px] leading-[22px] text-[#6B7280]">
            NIC number &amp; live camera capture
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

          {/* NIC front and back camera buttons */}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-[#111827]">
              National Identity Card photos (Live Camera)
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Capture NIC front */}
              <button
                type="button"
                onClick={() => setCameraMode("nic-front")}
                className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]"
              >
                <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                  <img src={iconCamera} alt="" aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-[#111827]">
                    {data.nicFrontName || "Capture front"}
                  </span>
                  {data.nicFrontName ? (
                    <span className="block text-[11px] font-medium text-emerald-600">
                      Captured · Click to retake
                    </span>
                  ) : null}
                </span>
              </button>

              {/* Capture NIC back */}
              <button
                type="button"
                onClick={() => setCameraMode("nic-back")}
                className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]"
              >
                <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                  <img src={iconCamera} alt="" aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-[#111827]">
                    {data.nicBackName || "Capture back"}
                  </span>
                  {data.nicBackName ? (
                    <span className="block text-[11px] font-medium text-emerald-600">
                      Captured · Click to retake
                    </span>
                  ) : null}
                </span>
              </button>
            </div>
          </div>

          {/* Live selfie camera capture button */}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-[#111827]">
              Photo of yourself (Live Camera)
            </span>
            <button
              type="button"
              onClick={() => setCameraMode("selfie")}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-left transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]"
            >
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                <img src={iconCamera} alt="" aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-[#111827]">
                  {data.selfieName || "Take a live selfie"}
                </span>
                {data.selfieName ? (
                  <span className="block text-[11px] font-medium text-emerald-600">
                    Selfie captured · Click to retake
                  </span>
                ) : null}
              </span>
            </button>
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

      {/* Live camera popup for NIC and selfie */}
      <SelfieCameraModal
        open={cameraMode !== null}
        mode={cameraMode ?? "selfie"}
        onCancel={() => setCameraMode(null)}
        onConfirm={handleCameraConfirm}
      />
    </>
  );
}
