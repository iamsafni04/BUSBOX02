// Reusable selfie verification camera modal matching Figma Capture & Review screens.
import { useState } from "react";
import cameraImg from "../../assets/auth/illustration-camera.svg";
import reviewedImg from "../../assets/auth/illustration-reviewed-photo.svg";
import cameraFeedImg from "../../assets/auth/camera-feed.svg";
import faceGuidesImg from "../../assets/auth/face-guides.svg";

type Props = {
  open: boolean;
  onCancel: () => void;
  onConfirm: (fileName: string) => void;
};

export function SelfieCameraModal({ open, onCancel, onConfirm }: Props) {
  const [captured, setCaptured] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-[602px] space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-xl">
        {/* Heading + top-right 3D camera illustration */}
        <div className="relative space-y-1 pr-20">
          <p className="text-[11px] font-bold tracking-wide text-[#B91C1C]">
            IDENTITY VERIFICATION
          </p>
          <h2 className="text-3xl font-bold text-[#111827]">
            {captured ? "Review your selfie" : "Take a selfie"}
          </h2>
          <p className="text-sm text-[#6B7280]">
            {captured
              ? "Make sure your face is clear before submitting."
              : "Center your face in the frame and look straight at the camera."}
          </p>
          <img
            src={captured ? reviewedImg : cameraImg}
            alt=""
            className="absolute top-0 right-0 h-16 w-19 object-contain"
          />
        </div>

        {/* Camera frame preview */}
        <div className="relative h-72 w-full overflow-hidden rounded-xl bg-[#182235]">
          <img src={cameraFeedImg} alt="Selfie preview" className="h-full w-full object-cover" />

          {!captured && (
            <img
              src={faceGuidesImg}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />
          )}

          <span
            className={`absolute top-3 left-3 rounded-md px-2.5 py-1 text-[10px] font-bold ${
              captured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-white text-[#111827]"
            }`}
          >
            {captured ? "PHOTO CAPTURED" : "CAMERA PREVIEW"}
          </span>
        </div>

        {/* Modal actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (captured) setCaptured(false);
              else onCancel();
            }}
            className="h-12 cursor-pointer rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-sm font-semibold text-[#DC2626] hover:bg-red-100"
          >
            {captured ? "Retake" : "Cancel"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!captured) {
                setCaptured(true);
              } else {
                setCaptured(false);
                onConfirm("selfie-verified.jpg");
              }
            }}
            className="h-12 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C]"
          >
            {captured ? "Submit" : "Take photo"}
          </button>
        </div>
      </div>
    </div>
  );
}