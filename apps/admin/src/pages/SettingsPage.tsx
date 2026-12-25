// System Settings screen matching Figma 14 — Admin System Settings for security, QR/OTP, and alerts.
import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@busbox/ui";

/**
 * Lets administrators configure QR signature enforcement, receiver OTP expiry, and automated alert policies.
 */
export function SettingsPage() {
  const [enforceQrHmac, setEnforceQrHmac] = useState(true);
  const [requireOtpHandover, setRequireOtpHandover] = useState(true);
  const [autoNotifyAccident, setAutoNotifyAccident] = useState(true);
  const [otpExpiryMinutes, setOtpExpiryMinutes] = useState(30);
  const [maxCodLimitLkr, setMaxCodLimitLkr] = useState(100000);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#111827]">Security &amp; Parcel Custody Controls</h2>
            <p className="text-xs text-[#6B7280]">Enforced across Hub, Conductor, Customer, and Bus portals</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <label className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <div>
              <div className="text-sm font-bold text-[#111827]">Require HMAC-SHA256 Signed QR Labels</div>
              <div className="text-xs text-[#6B7280]">Prevents counterfeit or duplicated hub QR parcel tags</div>
            </div>
            <input
              type="checkbox"
              checked={enforceQrHmac}
              onChange={(e) => setEnforceQrHmac(e.target.checked)}
              className="h-4 w-4 accent-[#DC2626]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <div>
              <div className="text-sm font-bold text-[#111827]">Require 6-Digit Receiver OTP on Roadside Delivery</div>
              <div className="text-xs text-[#6B7280]">Conductors must verify OTP or Receiver Bill QR before handover</div>
            </div>
            <input
              type="checkbox"
              checked={requireOtpHandover}
              onChange={(e) => setRequireOtpHandover(e.target.checked)}
              className="h-4 w-4 accent-[#DC2626]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <div>
              <div className="text-sm font-bold text-[#111827]">Instant Admin SMS/Bell Alert on Conductor Accident</div>
              <div className="text-xs text-[#6B7280]">Flags road incidents immediately on the Live Sri Lanka Map</div>
            </div>
            <input
              type="checkbox"
              checked={autoNotifyAccident}
              onChange={(e) => setAutoNotifyAccident(e.target.checked)}
              className="h-4 w-4 accent-[#DC2626]"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Delivery OTP Validity (Minutes)</label>
              <input
                type="number"
                value={otpExpiryMinutes}
                onChange={(e) => setOtpExpiryMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Maximum COD Parcel Limit (LKR)</label>
              <input
                type="number"
                value={maxCodLimitLkr}
                onChange={(e) => setMaxCodLimitLkr(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> System settings saved
            </span>
          ) : (
            <span />
          )}
          <Button variant="primary" onClick={handleSave}>Save System Settings</Button>
        </div>
      </div>
    </div>
  );
}
