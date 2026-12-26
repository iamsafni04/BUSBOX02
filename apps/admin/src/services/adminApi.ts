// Service layer connecting the Admin Portal frontend to the shared BusBox Express + Supabase API.
import type {
  AdminBus,
  AdminBusOperator,
  AdminCustomer,
  AdminHub,
  AdminIncident,
  AdminNotification,
  AdminParcel,
  AdminPayout,
  AdminPricingConfig,
  AdminRoute,
  AdminUserRole,
  ConductorRevenueRow,
} from "./adminData";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "");
const TOKEN_STORAGE_KEY = "busbox_admin_access_token";

/** Returns the stored Supabase JWT for authenticated Admin API requests. */
export function getStoredAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Saves or clears the Admin Bearer token in sessionStorage. */
export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage quota errors in private browser contexts.
  }
}

/** Shared helper sending JSON requests to apps/api with optional Bearer token. */
async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredAdminToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `API request failed (${res.status})`);
  }
  return data as T;
}

export interface ApiHealthResponse {
  status: string;
  supabaseConfigured: boolean;
  databaseStatus: "connected" | "not_configured" | "error";
  hubCount: number | null;
  dbError?: string;
}

export interface AdminOverviewPayload {
  connected: boolean;
  hubs: AdminHub[];
  customers: AdminCustomer[];
  users: AdminUserRole[];
  buses: AdminBus[];
  routes: AdminRoute[];
  parcels: AdminParcel[];
  payouts: AdminPayout[];
  conductorRevenue: ConductorRevenueRow[];
  incidents: (AdminIncident & { kind?: "complaint" | "breakdown" | "exception" })[];
  pricing: AdminPricingConfig | null;
  notifications: AdminNotification[];
  busOperators: AdminBusOperator[];
}

/** Checks whether apps/api is online and connected to the shared Supabase PostgreSQL database. */
export async function checkApiHealth(): Promise<ApiHealthResponse | null> {
  try {
    return await apiRequest<ApiHealthResponse>("/health");
  } catch {
    return null;
  }
}

/** Authenticates an administrator against Supabase Auth via apps/api and stores the JWT. */
export async function loginAdminViaApi(email: string, password: string) {
  const result = await apiRequest<{
    accessToken: string;
    user: { id: string; email: string; displayName: string; role: string };
  }>("/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setStoredAdminToken(result.accessToken);
  return result.user;
}

/** Loads the unified live Admin overview aggregated from all shared Supabase tables. */
export async function fetchAdminOverview(): Promise<AdminOverviewPayload> {
  return apiRequest<AdminOverviewPayload>("/admin/overview");
}

/** Registers a new regional transfer hub AND provisions its Hub Operator login email & password. */
export async function createHubViaApi(payload: {
  code: string;
  name: string;
  city: string;
  province: string;
  managerName: string;
  phone: string;
  dailyCapacity: number;
  managerEmail?: string;
  managerPassword?: string;
  managerNic?: string;
  employeeCode?: string;
}) {
  return apiRequest("/admin/hubs", { method: "POST", body: JSON.stringify(payload) });
}

/** Updates a Bus Management operator company's approval status (APPROVED / SUSPENDED / PENDING). */
export async function updateBusOperatorStatusViaApi(
  busOperatorId: string,
  approvalStatus: "PENDING" | "APPROVED" | "SUSPENDED"
) {
  return apiRequest(`/admin/bus-operators/${busOperatorId}`, {
    method: "PATCH",
    body: JSON.stringify({ approvalStatus }),
  });
}

/** Registers a new inter-city route and ordered route_stops via the Admin API. */
export async function createRouteViaApi(payload: {
  name: string;
  stops: string[];
}) {
  return apiRequest("/admin/routes", { method: "POST", body: JSON.stringify(payload) });
}

/** Registers a new partner bus in public.buses via the Admin API. */
export async function createBusViaApi(payload: {
  plateNumber: string;
  parcelCapacity: number;
  operatorId?: string;
}) {
  return apiRequest("/admin/buses", { method: "POST", body: JSON.stringify(payload) });
}

/** Creates a staff account with full Sri Lankan government/KYC details, OTP phone, email & initial password. */
export async function createStaffUserViaApi(payload: {
  name: string;
  email: string;
  password: string;
  phone: string;
  nicNumber: string;
  address: string;
  role: "ADMIN" | "CUSTOMER" | "HUB_OPERATOR" | "CONDUCTOR" | "BUS_OPERATOR";
  hubId?: string;
  employeeCode?: string;
  ntcLicenseNo?: string;
  licenseExpiryDate?: string;
  companyName?: string;
  brNumber?: string;
  ntcPermitNo?: string;
  emergencyPhone?: string;
}) {
  return apiRequest("/admin/users", { method: "POST", body: JSON.stringify(payload) });
}

/** Approves or rejects a newly registered customer's KYC verification status. */
export async function verifyCustomerViaApi(
  customerId: string,
  status: "VERIFIED" | "REJECTED" | "UNVERIFIED",
  note?: string
) {
  return apiRequest(`/admin/customers/${customerId}/verify`, {
    method: "PATCH",
    body: JSON.stringify({ status, note }),
  });
}

/** Bans/unbans a customer or suspends/restores a staff account in public.profiles. */
export async function updateUserActiveViaApi(
  userId: string,
  active: boolean,
  banReason?: string | null
) {
  return apiRequest(`/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ active, banReason }),
  });
}

/** Updates active tariff rules inside public.pricing_rules. */
export async function savePricingViaApi(pricing: AdminPricingConfig) {
  return apiRequest("/admin/pricing", { method: "PUT", body: JSON.stringify(pricing) });
}

/** Marks a Conductor or COD Customer settlement as PAID inside public.settlements. */
export async function paySettlementViaApi(settlementId: string) {
  return apiRequest(`/admin/settlements/${settlementId}/pay`, { method: "POST" });
}

/** Resolves a complaint, breakdown report, or parcel exception in Supabase. */
export async function resolveIncidentViaApi(
  kind: "complaint" | "breakdown" | "exception",
  id: string
) {
  return apiRequest(`/admin/incidents/${kind}/${id}/resolve`, { method: "PATCH" });
}
