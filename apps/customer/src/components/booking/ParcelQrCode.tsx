// Renders a scannable QR code image for a BusBox parcel booking and receiver handover OTP.
import { useState } from "react";

// Build the text encoded inside the QR code for Conductors and Hub staff to scan.
export function buildReceiverQrValue(bookingId: string, otpCode: string): string {
  const cleanOtp = otpCode.replace(/[^0-9A-Za-z]/g, "");
  return `BUSBOX|${bookingId.trim()}|OTP:${cleanOtp}`;
}

// Build the shareable receiver collection pass URL.
export function buildReceiverPassUrl(bookingId: string): string {
  return `${window.location.origin}/receiver-pass?id=${encodeURIComponent(bookingId)}`;
}

type Props = {
  value: string;
  size?: number;
  label?: string;
};

// Shows a scannable QR image using a lightweight QR image URL (with an offline fallback box).
export function ParcelQrCode({ value, size = 180, label = "BusBox parcel QR code" }: Props) {
  const [failed, setFailed] = useState(false);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&data=${encodeURIComponent(value)}`;

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-center text-[11px] text-[#6B7280]"
      >
        <p className="font-semibold text-[#111827]">QR unavailable offline</p>
        <p className="mt-1 break-all text-[10px]">{value}</p>
      </div>
    );
  }

  return (
    <img
      src={qrImageUrl}
      alt={label}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className="rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xs"
    />
  );
}
