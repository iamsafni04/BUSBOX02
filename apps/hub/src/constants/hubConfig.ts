/** Shared configuration for the Hub Management portal. */
export const HUB_CONFIG = {
  portalName: "Hub Portal",
  supportPhone: "+94 123456789",
  otpLength: 6,
} as const;

/** Standard parcel and complaint status values used across Hub Management. */
export const HUB_STATUS = {
  atOriginHub: "AT_ORIGIN_HUB",
  dropOffVerified: "Drop-off Verified",
  complaintSubmitted: "Submitted",
} as const;

/** Default placeholder identifiers (empty until user searches a live booking). */
export const DEFAULT_IDS = {
  parcelId: "",
  trackingParcelId: "",
  bookingNumber: "",
} as const;
