// Booking step 3: parcel weight, size, category, and optional photo.
import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { BackIconButton } from "@busbox/ui";
import specsImg from "../../assets/booking/illustration-specifications.svg";

// Parcel weight, size, category, and photo fields.
export type ParcelSpecsData = {
  weight: string;
  unit: "kg" | "lb";
  heightCm: string;
  widthCm: string;
  lengthCm: string;
  category: string;
  photoName: string;
  photoFile?: File | null;
};

type Props = {
  specs: ParcelSpecsData;
  onChange: (updated: ParcelSpecsData) => void;
  onBack: () => void;
  onGenerate: () => void;
};

// Shows parcel detail inputs and buttons to save draft or generate booking.
export function BookingStepSpecs({ specs, onChange, onBack, onGenerate }: Props) {
  // Shows a confirmation message when the user saves as draft.
  const [draftSaved, setDraftSaved] = useState(false);

  const inputStyle =
    "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]";

  // Save the uploaded photo's file name and real File for Supabase Storage.
  function handlePhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onChange({ ...specs, photoName: file.name, photoFile: file });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">Parcel specifications</h2>
          <img src={specsImg} alt="" className="h-10 w-10 object-contain" />
        </div>

        {/* Weight input with kg / lb toggle */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <div className="space-y-1.5 sm:col-span-5">
            <label className="block text-xs font-semibold text-[#111827]">
              Parcel weight
            </label>
            <input
              type="text"
              value={specs.weight}
              onChange={(e) => onChange({ ...specs, weight: e.target.value })}
              placeholder="4.5"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <span className="block text-xs font-semibold text-[#111827]">Weight unit</span>
            <div className="flex h-11 items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1">
              <button
                type="button"
                onClick={() => onChange({ ...specs, unit: "kg" })}
                className={`h-full flex-1 cursor-pointer rounded-lg text-xs font-semibold ${
                  specs.unit === "kg"
                    ? "bg-[#FEF2F2] text-[#DC2626]"
                    : "text-[#6B7280]"
                }`}
              >
                kg
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...specs, unit: "lb" })}
                className={`h-full flex-1 cursor-pointer rounded-lg text-xs font-semibold ${
                  specs.unit === "lb"
                    ? "bg-[#FEF2F2] text-[#DC2626]"
                    : "text-[#6B7280]"
                }`}
              >
                lb
              </button>
            </div>
          </div>
        </div>

        {/* Height, Width, Length */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">Height (cm)</label>
            <input
              type="text"
              value={specs.heightCm}
              onChange={(e) => onChange({ ...specs, heightCm: e.target.value })}
              placeholder="20"
              className={inputStyle}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">Width (cm)</label>
            <input
              type="text"
              value={specs.widthCm}
              onChange={(e) => onChange({ ...specs, widthCm: e.target.value })}
              placeholder="25"
              className={inputStyle}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">Length (cm)</label>
            <input
              type="text"
              value={specs.lengthCm}
              onChange={(e) => onChange({ ...specs, lengthCm: e.target.value })}
              placeholder="35"
              className={inputStyle}
            />
          </div>
        </div>

        {/* Contents category */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#111827]">
            Contents category
          </label>
          <input
            type="text"
            value={specs.category}
            onChange={(e) => onChange({ ...specs, category: e.target.value })}
            placeholder="Auto Spare Parts (B2B)"
            className={inputStyle}
          />
        </div>

        {/* Optional parcel photo upload box */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#111827]">Parcel photo</span>
          <label className="flex h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] text-xs font-semibold text-[#DC2626] hover:border-[#DC2626] hover:bg-[#FEF2F2]">
            <ImagePlus className="h-4.5 w-4.5" />
            <span>{specs.photoName || "Add parcel photo"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoPick}
              className="hidden"
            />
          </label>
        </div>

        {draftSaved && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            Booking draft saved locally.
          </p>
        )}
      </div>

      {/* Back, Save Draft, and Generate Booking buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <BackIconButton onClick={onBack} ariaLabel="Back to route" />
          <span className="text-xs font-medium text-[#6B7280]">Step 3 of 3</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDraftSaved(true)}
            className="h-11 cursor-pointer rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 text-sm font-semibold text-[#DC2626] hover:bg-red-100"
          >
            Save Booking as Draft
          </button>

          <button
            type="button"
            onClick={onGenerate}
            className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-6 text-sm font-semibold text-white hover:bg-[#B91C1C]"
          >
            Generate Booking Number
          </button>
        </div>
      </div>
    </div>
  );
}