// Use Supabase Auth and PostgREST with the operator's own permissions.
export const canChooseBackend = import.meta.env.DEV && location.port==="3005" && ["localhost","127.0.0.1"].includes(location.hostname) && import.meta.env.VITE_BUS_LOCAL !== "off";
// A fresh localhost sign-in defaults to practice. The team link opts in to Supabase.
if(canChooseBackend && location.pathname==="/login"){
  const mode=new URLSearchParams(location.search).get("backend");
  sessionStorage.setItem("bus-backend",mode==="supabase" ? "supabase" : "local");
}
const localPortal=canChooseBackend && sessionStorage.getItem("bus-backend")!=="supabase";
const url = localPortal ? "/training" : import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const key = localPortal ? "local" : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Only a loopback training build may talk to the disposable fixture.
export const training = url === "/training" && ["localhost","127.0.0.1"].includes(location.hostname);
// Only the isolated browser test build may use in-memory demo data.
export const live = import.meta.env.VITE_BUS_MODE !== "demo" || import.meta.env.VITE_BUS_TEST !== "isolated";
const storageKey = "bus-session:" + url;
export type Staff = {id:string; profile_id:string|null; employee:string; name:string; phone:string; nic:string; email:string; enabled:boolean; ready:boolean};
type Session = { admin?:boolean; company?: string; token: string; id: string; until: number };
export type Trip = {
  destination?: string;
  id: string; number: string; route: string; plate: string; conductor: string; conductor_id: string;
  departure: string; arrival: string; status: string;
  gps: null | { latitude: number; longitude: number; recorded_at: string; heading_deg: number | null };
  incident: null | { location: string; description: string };
};
export type Operations = {
  depot: string | null;
  operator: string;
  conductors: { id: string; name: string }[];
  targets: Record<string,string>;
  destinations: {id:string;name:string}[];
  incoming: {id:string;source:string;plate:string;number:string}[];
  fleet: { available:boolean; id: string; plate: string; reason: string | null; capacity: number }[];
  trips: Trip[];
};
export type Candidate = {uid:string;code:string;depot:string;login:string};
export type Vehicle = { home?:string;depot?:string;destination?:string;route?:string;departure?:string;arrival?:string;status?:string;editable?:boolean; id: string; plate_number: string; parcel_capacity: number };
export type Corridor = { id: string; name: string };
export type Stop = { position: number; roadside_name: string | null; hub_id: string | null };
export type Service = { route_number: string; service_day: number; departure_local: string; arrival_local: string; arrival_day_offset: number; valid_from: string; valid_until: string | null };

// Expire short sessions instead of storing a long-lived refresh token.
export function session(): Session | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (data?.token && data?.id && data.until > Date.now()) return data;
  } catch { /* A damaged session requires a new login. */ }
  return null;
}

// Translate backend failures without displaying database internals.
async function request<T>(path: string, token?: string, body?: object, method = body ? "POST" : "GET"): Promise<T> {
  if (!training && (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url || "") || !key?.startsWith("sb_publishable_")))
    throw Error("Check the Supabase URL and publishable key in apps/bus/.env.local.");
  const response = await fetch(url + path, {
    method, cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { apikey: key, "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body && path.startsWith("/rest") ? { Prefer: "return=representation" } : {}) },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    if(path.endsWith("/bus_save_vehicle") && response.status===409)throw Error("Plate already exists or this bus has an open trip.");
    if(path.endsWith("/bus_save_staff") && response.status===409)throw Error("Check for a duplicate employee ID, NIC or email. Complete assigned trips before deactivation.");
    if(path.endsWith("/bus_save_staff") && response.status===400)throw Error("Check the employee ID, NIC, phone and email.");
    if (path.includes("/rpc/")) {
      if (response.status === 404) throw Error("Dispatch API unavailable. Check migration 06.");
      if (response.status === 409) throw Error("Booking conflict, linked parcels or unavailable bus. Check the trip and conductor.");
      if (response.status === 400) throw Error("Check the details and future trip times.");
    }
    if (path.startsWith("/auth/v1/token") && response.status === 400) throw Error("Check your email and password.");
    if (response.status === 401 && token) {
      sessionStorage.removeItem(storageKey);
      throw Error("Session expired. Sign in again.");
    }
    if (response.status === 409) throw Error("This record already exists or conflicts with another record.");
    if (response.status === 403) throw Error("Access denied. Ask the lead to check operator permissions.");
    throw Error("Supabase request failed (" + response.status + "). Check project setup and migration 05.");
  }
  return response.status === 204 ? undefined as T : response.json();
}

// Only active operators enter the portal. RLS enforces access on the server.
export async function signIn(email: string, password: string) {
  if(!training && password==="practice")throw Error("Use your personal Supabase password. The practice password works only in local mode.");
  const auth = await request<{access_token: string; expires_in: number; user: {id: string}}>(
    "/auth/v1/token?grant_type=password", undefined, {email,password});
  const id = auth.user.id;
  const rows = await request<{id: string;role?:string}[]>("/rest/v1/profiles?select=id,role&id=eq." + id + "&role=in.(BUS_OPERATOR,ADMIN)&active=is.true", auth.access_token);
  const admin=rows[0]?.role==="ADMIN";
  if (rows[0]?.id !== id) throw Error("An active Bus Operator profile is required.");
  // Admin provisions the company separately from the user's role.
  const company = training || admin ? undefined : (await request<{company_name:string;approval_status:string}[]>(
    "/rest/v1/bus_operators?select=company_name,approval_status&profile_id=eq."+id,auth.access_token))[0];
  if (!training && !admin && company?.approval_status !== "APPROVED")
    throw Error("Ask Admin to approve your bus operator company.");
  sessionStorage.setItem(storageKey, JSON.stringify({id, admin, company:company?.company_name, token: auth.access_token, until: Date.now()+auth.expires_in*1000}));
}

// Clear local access immediately even if the network is down.
export function signOut() {
  const current = session();
  sessionStorage.removeItem(storageKey);
  if (current) void request("/auth/v1/logout?scope=local", current.token, undefined, "POST").catch(() => {});
}

// Public bus reads exist in the shared schema, so explicitly filter the fleet.
export function backend() {
  const user = session();
  if (!user) throw Error("Sign in again.");
  const owner = "operator_id=eq." + encodeURIComponent(user.id);
  const rest = <T>(path: string, body?: object, method?: string) =>
    request<T[]>("/rest/v1/" + path, user.token, body, method);
  return {
    roster: () => request<Staff[]>("/rest/v1/rpc/bus_roster",user.token,{}),
    saveStaff: (p_record:Partial<Staff>) => request<string>("/rest/v1/rpc/bus_save_staff",user.token,{p_record}),
    operations: () => request<Operations>("/rest/v1/rpc/bus_operations", user.token, {}),
    assign: (p_bus:string,p_route:string,p_conductor:string,p_departure:string,p_arrival:string,p_destination:string) =>
      request<string>("/rest/v1/rpc/bus_assign",user.token,{p_bus,p_route,p_conductor,p_departure,p_arrival,p_destination}),
    transfer: (p_trip:string,p_action:string) => request<boolean>("/rest/v1/rpc/bus_transfer_step",user.token,{p_trip,p_action}),
    cancel: (p_trip:string) => request<boolean>("/rest/v1/rpc/bus_cancel",user.token,{p_trip}),
    workshop: (p_bus:string,p_reason:string|null) =>
      request<boolean>("/rest/v1/rpc/bus_maintenance",user.token,{p_bus,p_reason}),
    reviewBatch:(p_ids:string[])=>request<Candidate[]>("/rest/v1/rpc/bus_review_batch",user.token,{p_ids}),
    directory: () => request<{vehicles:Vehicle[];depots:{id:string;name:string}[]}>("/rest/v1/rpc/bus_fleet_directory",user.token,{}),
    saveVehicle: (p_bus:string|null,p_depot:string|null,p_plate:string,p_capacity:number) =>
      request<string>("/rest/v1/rpc/bus_save_vehicle",user.token,{p_bus,p_depot,p_plate,p_capacity}),
    vehicles: () => rest<Vehicle>("buses?select=id,plate_number,parcel_capacity&" + owner + "&order=created_at.desc"),
    register: (plate_number: string, parcel_capacity: number) => rest<Vehicle>("buses", {operator_id:user.id,plate_number,parcel_capacity}),
    capacity: (id:string, parcel_capacity:number) => rest<Vehicle>("buses?id=eq."+encodeURIComponent(id)+"&"+owner,{parcel_capacity},"PATCH"),
    routes: () => rest<Corridor>("routes?select=id,name&"+owner+"&order=name"),
    createRoute: (name:string) => rest<Corridor>("routes",{operator_id:user.id,name}),
    stops: (id:string) => rest<Stop>("route_stops?select=position,roadside_name,hub_id&route_id=eq."+encodeURIComponent(id)+"&order=position"),
    addStop: (route_id:string,position:number,roadside_name:string) => rest<Stop>("route_stops",{route_id,position,roadside_name}),
    timetable: (id:string) => rest<Service>("bus_timetable_entries?select=route_number,service_day,departure_local,arrival_local,arrival_day_offset,valid_from,valid_until&route_id=eq."+encodeURIComponent(id)+"&order=service_day,departure_local"),
  };
}
