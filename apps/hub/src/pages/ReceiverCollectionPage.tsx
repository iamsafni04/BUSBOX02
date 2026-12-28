// Receiver OTP verification screen connected directly to live Supabase parcels & parcel_events.
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Package, User } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ReceiverCollectionPageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function ReceiverCollectionPage({ parcelId = "", onBack }: ReceiverCollectionPageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [otp, setOtp] = useState("");
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!parcelId) return;
    let active = true;
    hubApi.findParcelById(parcelId).then((data) => {
      if (active) {
        setParcel(data);
        setVerified(data?.parcelStatus === "DELIVERED");
      }
    });
    return () => {
      active = false;
    };
  }, [parcelId]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || verified) return;
    const targetId = parcel?.id || parcelId;
    if (!targetId) return;
    setIsSubmitting(true);
    try {
      const res = await hubApi.verifyReceiverOtp(targetId, otp);
      setResultMsg(res.message);
      if (res.success) setVerified(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Dispatched to Receiver</span>
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Receiver Collection · {parcel?.bookingNumber || parcelId || "Select a parcel"}
              </h2>
              <p className="text-xs text-[#6B7280]">
                {parcel ? `${parcel.origin} → ${parcel.destination}` : "No parcel selected yet"}
              </p>
            </div>
            <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">
              {verified ? "DELIVERED" : parcel?.parcelStatus ?? "Pending"}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
                <User className="h-3.5 w-3.5" />
                <span>RECEIVER</span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.receiver ?? "—"}</p>
              <p className="text-xs text-[#6B7280]">Sender: {parcel?.sender ?? "—"}</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
                <Package className="h-3.5 w-3.5" />
                <span>PARCEL STATUS</span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.handoverStatus ?? "—"}</p>
              <p className="text-xs text-[#6B7280]">Created: {parcel?.timestamp ?? "—"}</p>
            </div>
          </div>
        </div>

        {/* OTP Verification */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#DC2626]" />
            <h3 className="text-base font-bold text-[#111827]">Receiver OTP Verification</h3>
          </div>

          {verified ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#ECFDF5] p-4 text-sm font-semibold text-[#059669]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{resultMsg || "OTP verified! Parcel marked DELIVERED."}</span>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
              />
              {resultMsg && <p className="text-xs font-semibold text-[#DC2626]">{resultMsg}</p>}
              <button
                type="submit"
                disabled={isSubmitting || verified}
                className="w-full rounded-xl bg-[#DC2626] py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {isSubmitting ? "Verifying..." : "Verify & Mark Collected"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
