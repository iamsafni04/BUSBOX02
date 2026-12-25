// Versioned shared API contract registry and backend module ownership guide for all 5 BusBox portals.

export const API_CONTRACT_VERSION = "v1.0.0";

/** Shared synthetic hub codes & reference booking used across all 5 portals during testing. */
export const SHARED_TEST_IDS = {
  hubs: {
    colombo: "CMB-01",
    kandy: "KDY-01",
    batticaloa: "BCO-01",
    jaffna: "JAF-01",
    galle: "GLE-01",
  },
  sampleBookingNumber: "BBX-2026-8412",
  corridorExample: "Colombo (CMB-01) -> Batticaloa (BCO-01) -> Jaffna (JAF-01)",
};

/** Approved backend module boundaries inside apps/api/src/modules/ to prevent merge conflicts. */
export const BACKEND_MODULE_OWNERSHIP = {
  coreAndContracts: { owner: "Ahamed (Team Lead)", path: "apps/api/src/core & apps/api/src/contracts" },
  admin: { owner: "Ahamed", path: "apps/api/src/modules/admin", prefix: "/api/v1/admin" },
  fleet: { owner: "Atheef", path: "apps/api/src/modules/fleet", prefix: "/api/v1/fleet" },
  customer: { owner: "Mariyam / Zuha", path: "apps/api/src/modules/customer", prefix: "/api/v1/customer" },
  hub: { owner: "Amna", path: "apps/api/src/modules/hub", prefix: "/api/v1/hub" },
  conductor: { owner: "Hamsa / Hamza", path: "apps/api/src/modules/conductor", prefix: "/api/v1/conductor" },
};

/** Published Admin & Shared v1 endpoints consumed by portals via their service layers. */
export const PUBLISHED_ENDPOINTS = {
  shared: [
    "GET /api/v1/health",
    "GET /api/v1/contracts",
    "GET /api/v1/shared/hubs",
    "GET /api/v1/shared/pricing",
  ],
  admin: [
    "POST /api/v1/admin/auth/login",
    "GET /api/v1/admin/overview",
    "GET /api/v1/admin/users",
    "POST /api/v1/admin/users",
    "PATCH /api/v1/admin/users/:id",
    "GET /api/v1/admin/hubs",
    "POST /api/v1/admin/hubs",
    "POST /api/v1/admin/hubs/:hubId/operators",
    "GET /api/v1/admin/bus-operators",
    "PATCH /api/v1/admin/bus-operators/:id",
    "GET /api/v1/admin/buses",
    "POST /api/v1/admin/buses",
    "GET /api/v1/admin/routes",
    "POST /api/v1/admin/routes",
    "GET /api/v1/admin/parcels",
    "GET /api/v1/admin/pricing",
    "PUT /api/v1/admin/pricing",
    "POST /api/v1/admin/payments/verify",
    "GET /api/v1/admin/settlements",
    "POST /api/v1/admin/settlements/:id/pay",
    "PATCH /api/v1/admin/incidents/:kind/:id/resolve",
    "GET /api/v1/admin/audit-logs",
  ],
};
