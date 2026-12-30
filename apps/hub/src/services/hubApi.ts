// Unified barrel export for Hub Management services.
// Individual modules live in authService.ts, parcelService.ts, and supportService.ts.

import { authService, type HubUser } from "./authService";
import { parcelService, type ParcelRecord } from "./parcelService";
import { supportService } from "./supportService";

export type { HubUser, ParcelRecord };
export { authService, parcelService, supportService };

// Keep the page-facing service methods available from one object.
export const hubApi = {
  ...authService,
  ...parcelService,
  ...supportService,
};
