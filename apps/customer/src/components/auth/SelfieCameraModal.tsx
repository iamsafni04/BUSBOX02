// Reusable live camera verification -nic front back and selfie
import { useEffect, useRef, useState } from "react";
import cameraImg from "../../assets/auth/illustration-camera.svg";
import reviewedImg from "../../assets/auth/illustration-reviewed-photo.svg";
import cameraFeedImg from "../../assets/auth/camera-feed.svg";
import faceGuidesImg from "../../assets/auth/face-guides.svg";

// Supported live capture modes-elfie, NIC Front, and NIC Back.
export type CameraCaptureMode = "selfie" | "nic-front" | "nic-back";

type Props = {
  open: boolean;
  mode?: CameraCaptureMode;
  onCancel: () => void;
  onConfirm: (fileName: string, file: File | null) => void;
};

// Title, instructions, and output filename for each capture mode.
const MODE_CONFIG: Record<
  CameraCaptureMode,
  { captureTitle: string; reviewTitle: string; hint: string; fileName: string }
> = {
  selfie: {
    captureTitle: "Take a selfie",
    reviewTitle: "Review your selfie",
    hint: "Center your face in the frame and look straight at the camera.",
    fileName: "selfie-captured.jpg",
  },
  "nic-front": {
    captureTitle: "Capture NIC front",
    reviewTitle: "Review NIC front",
    hint: "Hold the front of your National Identity Card clearly inside the frame.",
    fileName: "nic-front-captured.jpg",
  },
  "nic-back": {
    captureTitle: "Capture NIC back",
    reviewTitle: "Review NIC back",
    hint: "Hold the back of your National Identity Card clearly inside the frame.",
    fileName: "nic-back-captured.jpg",
  },
};

// Opens the device camera via getUserMedia, captures a snapshot, the user review or retake.
export function SelfieCameraModal({
  open,
  mode = "selfie",
  onCancel,
  onConfirm,
}: Props) {
  // Stores the captured JPEG data URL once the user clicks selfie
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  // Tracks whether camera availabilityr permission denied).
  const [cameraError, setCameraError] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const config = MODE_CONFIG[mode];
  const isCaptured = photoUrl !== null;

  // turn off the webcam so the camera indicator light switches off
  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  // Start the live webcam whenever the modal opens in capture mode, and stop it on close.
  useEffect(() => {
    if (!open || isCaptured) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError("");

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Live camera not supported in this browser — using preview mode.");
        return;
      }

      try {
        // Prefer front camera for selfie and rear camera on phones for NIC, falling back to any laptop webcam.
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode === "selfie" ? "user" : "environment" } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const name = err instanceof DOMException ? err.name : "";
          if (name === "NotAllowedError" || name === "PermissionDeniedError") {
            setCameraError(
              "Camera blocked by browser — click the site settings icon next to localhost:3002 in the address bar and set Camera to Allow."
            );
          } else {
            setCameraError(
              "No webcam detected or camera is in use by another app — using preview mode."
            );
          }
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, isCaptured, mode]);

  // Reset captured state whenever the camera closes
  useEffect(() => {
    if (!open) {
      setPhotoUrl(null);
      setCameraError("");
    }
  }, [open]);

  // Hide the modal completely when it is not open.
  if (!open) return null;

  // Take a snapshot of the live webcam video as a JPEG image (or use a sample image if no camera is available).
  function handleTakePhoto() {
    const video = videoRef.current;
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setPhotoUrl(canvas.toDataURL("image/jpeg", 0.9));
        stopCamera();
        return;
      }
    }

    // stop running without webcam
    setPhotoUrl(cameraFeedImg);
    stopCamera();
  }

  // Convert the captured preview URL into a real File and send it back to the form.
  async function handleConfirmPhoto() {
    if (!photoUrl) return;
    const confirmedName = config.fileName;
    let file: File | null = null;
    try {
      const res = await fetch(photoUrl);
      const blob = await res.blob();
      file = new File([blob], confirmedName, { type: blob.type || "image/jpeg" });
    } catch {
      file = null;
    }
    setPhotoUrl(null);
    onConfirm(confirmedName, file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-[602px] space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-xl">
        {/* header with topic and logo*/}
        <div className="relative space-y-1 pr-20">
          <p className="text-[11px] font-bold tracking-wide text-[#B91C1C]">
            IDENTITY VERIFICATION
          </p>
          <h2 className="text-3xl font-bold text-[#111827]">
            {isCaptured ? config.reviewTitle : config.captureTitle}
          </h2>
          <p className="text-sm text-[#6B7280]">
            {isCaptured
              ? "Make sure the image is clear and readable before submitting."
              : config.hint}
          </p>
          <img
            src={isCaptured ? reviewedImg : cameraImg}
            alt=""
            className="absolute top-0 right-0 h-16 w-19 object-contain"
          />
        </div>

        {/* Live webcam feed or captured snapshot preview */}
        <div className="relative h-72 w-full overflow-hidden rounded-xl bg-[#182235]">
          {isCaptured ? (
            <img
              src={photoUrl}
              alt="Captured verification photo"
              className="h-full w-full object-cover"
            />
          ) : cameraError ? (
            <img
              src={cameraFeedImg}
              alt="Camera fallback preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${mode === "selfie" ? "-scale-x-100" : ""}`}
            />
          )}

          {/* Alignment overlay: face guide for selfie, card frame for NIC front/back */}
          {!isCaptured &&
            (mode === "selfie" ? (
              <img
                src={faceGuidesImg}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
            ) : (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
                <div className="h-44 w-72 rounded-xl border-2 border-dashed border-white/85 shadow-sm" />
              </div>
            ))}

          <span
            className={`absolute top-3 left-3 rounded-md px-2.5 py-1 text-[10px] font-bold ${
              isCaptured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-white text-[#111827]"
            }`}
          >
            {isCaptured ? "PHOTO CAPTURED" : "LIVE CAMERA"}
          </span>
        </div>

        {/* notice when browser camera permission is blocked or no webcam is detected */}
        {cameraError && !isCaptured && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            {cameraError}
          </p>
        )}

        {/* (Cancel/Take photo or Retake/Submit)button*/}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (isCaptured) {
                setPhotoUrl(null);
              } else {
                stopCamera();
                onCancel();
              }
            }}
            className="h-12 cursor-pointer rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-sm font-semibold text-[#DC2626] hover:bg-red-100"
          >
            {isCaptured ? "Retake" : "Cancel"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isCaptured) {
                handleTakePhoto();
              } else {
                void handleConfirmPhoto();
              }
            }}
            className="h-12 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C]"
          >
            {isCaptured ? "Submit" : "Take photo"}
          </button>
        </div>
      </div>
    </div>
  );
}