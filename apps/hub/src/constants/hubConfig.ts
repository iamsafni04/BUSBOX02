/** Shared configuration constants for the Colombo Central Hub portal. */
export const HUB_CONFIG = {
  portalName: "Hub Portal",
  operatorId: "hub-op-01",
  operatorName: "Amna",
  hubCode: "CMB-01",
  hubName: "Colombo Central Hub",
  supportPhone: "+94 123456789",
  minOtpLength: 4,
} as const;

/** Standard parcel and complaint status values used across Hub Management. */
export const HUB_STATUS = {
  atOriginHub: "AT_ORIGIN_HUB",
  dropOffVerified: "Drop-off Verified",
  complaintSubmitted: "Submitted",
} as const;

/** Default sample identifiers used for initial lookups and previews. */
export const DEFAULT_IDS = {
  parcelId: "BBX-90421",
  trackingParcelId: "BBX-90418",
  bookingNumber: "BB-2026-0501",
} as const;
