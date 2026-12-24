// Corporate sign-up - business registration document and selfie upload
import { useState } from "react";
import { BackIconButton } from "@busbox/ui";
import { SelfieCameraModal } from "./SelfieCameraModal";
import verifiedRegImg from "../../assets/auth/illustration-verified-registration.svg";
import uploadIcon from "../../assets/auth/icon-upload.svg";
import cameraIcon from "../../assets/auth/icon-camera.svg";

// Form fields for business registration step.
export type CorporateRegistrationData = {
  registrationNumber: string;
  docFrontName: string;
  docBackName: string;
  selfieName: string;
  docFrontFile?: File | null;
  docBackFile?: File | null;
  selfieFile?: File | null;
};

type Props = {
  data: CorporateRegistrationData;
  onChange: (
    field: "registrationNumber" | "docFrontName" | "docBackName" | "selfieName",
    value: string
  ) => void;
  onFileChange: (
    field: "docFrontFile" | "docBackFile" | "selfieFile",
    file: File | null
  ) => void;
  onBack: () => void;
  onNext: () => void;
};

//  verification form with BR document and selfie upload boxes.
export function CorporateStepRegistration({
  data,
  onChange,
  onFileChange,
  onBack,
  onNext,
}: Props) {
  const [error, setError] = useState("");
  // Controls if the selfie camera popup is open.
  const [selfieModalOpen, setSelfieModalOpen] = useState(false);

  // store selected file name and real File so it can be uploaded on signup
  function pickFile(
    field: "docFrontName" | "docBackName",
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (file) {
      onChange(field, file.name);
      onFileChange(field === "docFrontName" ? "docFrontFile" : "docBackFile", file);
    }
  }

  // Make sure a business registration number is entered before moving on.
  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    if (!data.registrationNumber.trim()) {
      setError("Please enter your business registration number.");
      return;
    }
    setError("");
    onNext();
  }

  return (
    <>
      <form onSubmit={handleNext} className="space-y-5">
      <div className="relative space-y-1.5 pr-20">
        <p className="text-[11px] font-bold tracking-wide text-[#B91C1C]">
          03 . BUSINESS REGISTRATION
        </p>
        <h2 className="text-[28px] leading-tight font-extrabold text-[#111827]">
          Verify your business registration
        </h2>
        <img
          src={verifiedRegImg}
          alt=""
          className="absolute top-0 right-0 h-16 w-19 object-contain"
        />
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="br-number" className="block text-xs font-semibold text-[#111827]">
            Business registration number
          </label>
          <input
            id="br-number"
            type="text"
            value={data.registrationNumber}
            onChange={(e) => onChange("registrationNumber", e.target.value)}
            placeholder="Enter registration number"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]"
          />
        </div>

        {/* Front and back business registration document uploads */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#111827]">
            Business registration document photos
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 hover:border-[#FECACA] hover:bg-[#FEF2F2]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2]">
                <img src={uploadIcon} alt="" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-[#111827]">
                  {data.docFrontName || "Upload front"}
                </span>
                {data.docFrontName && (
                  <span className="block text-[11px] text-emerald-600">Uploaded</span>
                )}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => pickFile("docFrontName", e)}
                className="hidden"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 hover:border-[#FECACA] hover:bg-[#FEF2F2]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2]">
                <img src={uploadIcon} alt="" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-[#111827]">
                  {data.docBackName || "Upload back"}
                </span>
                {data.docBackName && (
                  <span className="block text-[11px] text-emerald-600">Uploaded</span>
                )}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => pickFile("docBackName", e)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Live selfie camera capture button */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#111827]">Photo of yourself (Live Camera)</p>
          <button
            type="button"
            onClick={() => setSelfieModalOpen(true)}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-left hover:border-[#FECACA] hover:bg-[#FEF2F2]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2]">
              <img src={cameraIcon} alt="" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-[#111827]">
                {data.selfieName || "Take a live selfie"}
              </span>
              {data.selfieName && (
                <span className="block text-[11px] text-emerald-600">
                  Selfie captured · Click to retake
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3 pt-1">
        <BackIconButton onClick={onBack} ariaLabel="Back to corporate details" />
        <button
          type="submit"
          className="h-11 flex-1 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Next
        </button>
      </div>
      </form>

      {/* Live selfie verification modal */}
      <SelfieCameraModal
        open={selfieModalOpen}
        mode="selfie"
        onCancel={() => setSelfieModalOpen(false)}
        onConfirm={(fileName, file) => {
          onChange("selfieName", fileName);
          onFileChange("selfieFile", file);
          setSelfieModalOpen(false);
        }}
      />
    </>
  );
}