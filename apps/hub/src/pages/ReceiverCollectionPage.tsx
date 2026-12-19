import { useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Package, User } from "lucide-react";

interface ReceiverCollectionPageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function ReceiverCollectionPage({ parcelId = "BBX-90408", onBack }: ReceiverCollectionPageProps) {
  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setVerified(true);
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
              <h2 className="text-lg font-bold text-[#111827]">Receiver Collection — Ready · {parcelId}</h2>
              <p className="text-xs text-[#6B7280]">KDY-01 → CMB-01 · Ready at Colombo Central Hub</p>
            </div>
            <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#059669]">
              {verified ? "Collected" : "Ready for Collection"}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
                <User className="h-3.5 w-3.5" />
                <span>RECEIVER</span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#111827]">Malith Gunasekara</p>
              <p className="text-xs text-[#6B7280]">071 234 5678</p>
            </div>
            <div className="rounded-xl bg-[#F9FAFB] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
                <Package className="h-3.5 w-3.5" />
                <span>PARCEL</span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#111827]">Documents &amp; Books (1.5 kg)</p>
              <p className="text-xs text-[#6B7280]">Arrived: 16 Dec 2026, 08:15</p>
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
              <span>OTP verified! Parcel handed over to receiver.</span>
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
              <button
                type="submit"
                className="w-full rounded-xl bg-[#DC2626] py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
              >
                Verify &amp; Mark Collected
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
