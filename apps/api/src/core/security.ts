// Shared security helpers for HMAC-SHA256 QR labels, 6-digit delivery OTPs, and audit logging.
import crypto from "node:crypto";
import { env, isSupabaseConfigured } from "../config/env.js";
import { getSupabaseAdmin } from "./supabase.js";

/** Signed payload embedded inside printed BusBox parcel QR labels. */
export interface QrPayload {
  parcelId: string;
  bookingNumber: string;
  originHubCode: string;
  issuedAt: string;
}

/** Creates an HMAC-SHA256 signed QR token that conductors and hubs verify on the server. */
export function signQrPayload(payload: QrPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", env.qrSigningSecret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

/** Validates an incoming QR token signature and returns its decoded payload if authentic. */
export function verifyQrToken(token: string): QrPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", env.qrSigningSecret)
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as QrPayload;
  } catch {
    return null;
  }
}

/** Generates a random 6-digit numeric OTP for roadside or hub parcel handover verification. */
export function generateDeliveryOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

/** Produces a salted SHA-256 hash of a delivery OTP so raw OTPs are never stored in plaintext. */
export function hashDeliveryOtp(parcelId: string, otp: string): string {
  return crypto
    .createHmac("sha256", env.qrSigningSecret)
    .update(`${parcelId}:${otp.trim()}`)
    .digest("hex");
}

/** Records an immutable audit trail entry into public.audit_logs when Supabase is connected. */
export async function writeAuditLog(entry: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("audit_logs").insert({
      actor_id: entry.actorId ?? null,
      actor_role: entry.actorRole,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // Audit logging never crashes the primary transaction if audit_logs migration is not yet applied.
  }
}
