// Finds a booking and, on the Customer Drop-offs screen, accepts it at this hub.
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Printer, QrCode, Search, X } from "lucide-react";
import QRCode from "qrcode";
import { HUB_STATUS } from "../constants/hubConfig";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface BookingLookupCardProps {
  hubId?: string;
  mode?: "intake" | "lookup-only";
}

interface BarcodeDetectorLike {
  detect(video: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike;
}

// Looks up a booking in both intake and lookup-only screens.
// Only intake mode can accept the parcel or create a label.
export function BookingLookupCard({
  hubId,
  mode = "intake",
}: BookingLookupCardProps) {
  const canAcceptParcel = mode === "intake";

  // Keep the search result and current lookup status for the details card.
  const [bookingInput, setBookingInput] = useState("");
  const [bookingParcel, setBookingParcel] = useState<ParcelRecord | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // These states are used only by the Customer Drop-offs intake flow.
  const [showScanner, setShowScanner] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [acceptanceError, setAcceptanceError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Accept the parcel first, then show its QR label for printing.
  const handleGenerateQr = async () => {
    if (!canAcceptParcel || !bookingParcel) return;
    if (!hubId) {
      setAcceptanceError("Your account is not assigned to a hub. Contact an administrator.");
      return;
    }

    setAcceptanceError(null);
    setIsAccepting(true);
    try {
      const dataUrl = await QRCode.toDataURL(bookingParcel.id, { width: 160, margin: 1 });
      await hubApi.acceptParcelAtHub(bookingParcel.id, hubId);
      setBookingParcel({
        ...bookingParcel,
        parcelStatus: HUB_STATUS.atOriginHub,
        handoverStatus: HUB_STATUS.dropOffVerified,
      });
      setQrDataUrl(dataUrl);
      setQrGenerated(true);
    } catch (error) {
      setAcceptanceError(error instanceof Error ? error.message : "Unable to accept this parcel.");
    } finally {
      setIsAccepting(false);
    }
  };

  // Clear the previous result before searching for another booking.
  const handleLookup = async (bookingNo: string) => {
    const target = bookingNo.trim();
    setBookingParcel(null);
    setShowDetails(false);
    setLookupError(null);
    setAcceptanceError(null);
    setQrGenerated(false);

    if (!target) {
      setLookupError("Enter a booking number to search.");
      setShowDetails(true);
      return;
    }

    setIsLookingUp(true);
    setShowDetails(true);
    try {
      const found = await hubApi.lookupBooking(target);
      setBookingParcel(found);
      if (!found) setLookupError(`No booking found for "${target}".`);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : "Unable to look up this booking.");
    } finally {
      setIsLookingUp(false);
    }
  };

  // Start the camera only while the intake scanner is open, and stop it when closed.
  useEffect(() => {
    if (!canAcceptParcel || !showScanner) return;

    let active = true;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;
    setCameraError(null);

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        const BarcodeDetectorCtor = (window as WindowWithBarcodeDetector).BarcodeDetector;
        if (BarcodeDetectorCtor) {
          const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });

          // Check camera frames until a QR code is found or the scanner closes.
          const scanFrame = async () => {
            if (!active) return;

            try {
              const [code] = await detector.detect(video);
              const bookingNumber = code?.rawValue.trim();

              if (bookingNumber) {
                setBookingInput(bookingNumber);
                setShowScanner(false);
                handleLookup(bookingNumber);
                return;
              }
            } catch {
              // Try the next frame if this one cannot be read.
            }

            timerId = window.setTimeout(scanFrame, 300);
          };

          timerId = window.setTimeout(scanFrame, 300);
        }
      } catch (err) {
        if (active) {
          setCameraError(
            err instanceof Error ? err.message : "Unable to access camera. Please allow camera permission."
          );
        }
      }
    };

    startCamera();

    return () => {
      active = false;
      if (timerId !== null) window.clearTimeout(timerId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [canAcceptParcel, showScanner]);

  return (
    <div className="space-y-6">
      {/* Booking Lookup */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-lg font-bold text-[#111827]">Booking Lookup</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={bookingInput}
              onChange={(e) => setBookingInput(e.target.value)}
              placeholder="Booking number (e.g. BB-2026-0501)"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleLookup(bookingInput)}
            disabled={isLookingUp}
            className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
          >
            {isLookingUp ? "Searching..." : "Search Booking"}
          </button>
          {canAcceptParcel && (
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-5 py-2.5 text-sm font-bold text-[#DC2626] transition hover:bg-[#FEE2E2]"
            >
              <QrCode className="h-4 w-4" />
              <span>Scan QR</span>
            </button>
          )}
        </div>
      </div>

      {/* Booking Details + Print Label (shown after Search Booking) */}
      {showDetails && isLookingUp && (
        <div role="status" className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-sm text-[#6B7280]">
          Searching booking...
        </div>
      )}
      {showDetails && !isLookingUp && lookupError && (
        <div className="rounded-2xl border border-red-200 bg-[#FEF2F2] p-5 text-sm font-semibold text-[#B91C1C]">
          {lookupError}
        </div>
      )}

      {showDetails && bookingParcel && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#111827]">
              Booking Details · {bookingParcel.bookingNumber || bookingParcel.id}
            </h3>
            <span className="rounded-full border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1 text-[11px] font-bold text-[#DC2626]">
              {bookingParcel.parcelStatus} · {bookingParcel.handoverStatus}
            </span>
          </div>

          {canAcceptParcel && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#059669]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Ready for QR</span>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">PARCEL INFORMATION</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.id}</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">{bookingParcel.parcelStatus} · {bookingParcel.handoverStatus}</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">ROUTE &amp; DATE</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.origin} → {bookingParcel.destination}</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">Booked: {bookingParcel.timestamp}</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">SENDER</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.sender}</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <p className="text-[11px] font-bold uppercase text-[#6B7280]">RECEIVER</p>
              <p className="mt-1 text-sm font-bold text-[#111827]">{bookingParcel.receiver}</p>
            </div>
          </div>

          {canAcceptParcel && (
            <div className="mt-5">
              <button
                type="button"
                onClick={handleGenerateQr}
                disabled={isAccepting || qrGenerated}
                className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
              >
                {isAccepting ? "Accepting Parcel..." : qrGenerated ? "QR Label Generated" : "Generate QR Label"}
              </button>
              {acceptanceError && (
                <p role="alert" className="mt-3 text-sm font-semibold text-[#B91C1C]">
                  {acceptanceError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Print Label (shown after QR Label is generated) */}
        {canAcceptParcel && qrGenerated && (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-lg font-bold text-[#111827]">Print Label</h3>
          <div className="mt-4 flex items-center gap-4 rounded-xl border border-[#E5E7EB] p-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR ${bookingParcel.id}`}
                className="h-20 w-20 shrink-0 rounded-lg border border-[#E5E7EB] bg-white p-1"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-[#111827] text-white">
                <QrCode className="h-14 w-14" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase text-[#6B7280]">BUSBOX PARCEL LABEL</p>
              <p className="text-sm font-extrabold text-[#111827]">{bookingParcel.id}</p>
              <p className="text-xs font-semibold text-[#374151]">{bookingParcel.origin} → {bookingParcel.destination}</p>
              <p className="text-xs text-[#6B7280]">{bookingParcel.receiver}</p>
              <p className="text-xs text-[#6B7280]">
                {bookingParcel.description || "Description unavailable"}
                {bookingParcel.weightKg != null ? ` · ${bookingParcel.weightKg} kg` : ""}
                {bookingParcel.dimensions ? ` · ${bookingParcel.dimensions}` : ""}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
          >
            <Printer className="h-4 w-4" />
            <span>Print Label</span>
          </button>
        </div>
        )}
      </div>
      )}

      {/* QR Scanning Portal Modal */}
      {canAcceptParcel && showScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#DC2626]" />
                <h3 className="text-base font-bold text-[#111827]">Scan Booking QR</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border-2 border-dashed border-[#DC2626]/40 bg-[#111827]">
              {cameraError ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center text-white">
                  <QrCode className="h-12 w-12 text-red-400" />
                  <p className="mt-3 text-xs font-medium text-red-200">{cameraError}</p>
                </div>
              ) : (
                <div className="relative aspect-video w-full bg-black">
                  <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
                  <p className="absolute bottom-2 left-0 right-0 text-center text-xs font-medium text-white/85">
                    Align customer booking QR code inside frame
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F9FAFB]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
