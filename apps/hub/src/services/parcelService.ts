// Parcel, Trip, and Dashboard service for BusBox Hub Management.
import { supabase } from "./supabaseClient";
import { HUB_CONFIG } from "../constants/hubConfig";

export interface ParcelRecord {
  id: string;
  bookingNumber?: string | null;
  sender: string;
  receiver: string;
  origin: string;
  destination: string;
  bus: string;
  handoverStatus: string;
  parcelStatus: string;
  description?: string | null;
  weightKg?: number | null;
  dimensions?: string | null;
  timestamp: string;
}

const PARCEL_SELECT =
  "*, customer_parcel_details!customer_parcel_details_parcel_id_fkey(category, weight_kg, dimensions_cm, origin_method, destination_method)";
const PARCEL_WITH_CUSTOMER_DETAILS_SELECT =
  "*, customer_parcel_details!customer_parcel_details_parcel_id_fkey!inner(category, weight_kg, dimensions_cm, origin_method, destination_method)";

// Confirm a database value is an object before reading its fields.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Read the related parcel-detail row, whether Supabase returns one row or a list.
function getCustomerParcelDetails(value: unknown): Record<string, unknown> | null {
  const detail = Array.isArray(value) ? value[0] : value;
  return isRecord(detail) ? detail : null;
}

// Convert a numeric database value safely, including numeric strings.
function getNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Convert a raw Supabase `parcels` row into the UI `ParcelRecord` shape. */
function mapParcelRow(row: Record<string, unknown>): ParcelRecord {
  const customerDetails = getCustomerParcelDetails(row.customer_parcel_details);
  return {
    id: String(row.id),
    bookingNumber: row.booking_number ? String(row.booking_number) : null,
    sender: String(row.sender_name ?? ""),
    receiver: String(row.receiver_name ?? ""),
    origin: String(row.origin_hub ?? ""),
    destination: String(row.destination_hub ?? ""),
    bus: row.bus_number ? String(row.bus_number) : "—",
    handoverStatus: String(row.handover_status ?? ""),
    parcelStatus: String(row.parcel_status ?? ""),
    description:
      typeof customerDetails?.category === "string"
        ? customerDetails.category
        : row.description
          ? String(row.description)
          : null,
    weightKg: getNumber(customerDetails?.weight_kg ?? row.weight_kg),
    dimensions:
      typeof customerDetails?.dimensions_cm === "string"
        ? customerDetails.dimensions_cm
        : row.dimensions
          ? String(row.dimensions)
          : null,
    timestamp: new Date(String(row.created_at)).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export const parcelService = {
  /** Fetch incoming parcels dropped off by customers or handed over by conductors. */
  async getReceivedParcels(
    source: "customer" | "conductor",
    list: "hub" | "conductor" = "hub",
    hubFilter?: string
  ): Promise<ParcelRecord[]> {
    let query = supabase.from("parcels").select(
      source === "customer" ? PARCEL_WITH_CUSTOMER_DETAILS_SELECT : PARCEL_SELECT
    );
    if (source === "conductor") {
      query = query.eq("source", source).eq("list_type", list);
    } else {
      query = query
        .in("source", ["CUSTOMER_PORTAL", "customer"])
        .eq("customer_parcel_details.origin_method", "nearest-hub");
      if (hubFilter) {
        query = query.ilike("origin_hub", `%${hubFilter}%`);
      }
    }
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapParcelRow);
  },

  /** Fetch outgoing parcels awaiting receiver collection or dispatched with conductors. */
  async getSentParcels(
    mode: "receiver" | "conductor",
    list: "hub" | "conductor" = "hub",
    hubFilter?: string
  ): Promise<ParcelRecord[]> {
    let query = supabase.from("parcels").select(
      mode === "receiver" ? PARCEL_WITH_CUSTOMER_DETAILS_SELECT : PARCEL_SELECT
    );
    if (mode === "receiver") {
      query = query
        .eq("parcel_status", "READY_FOR_COLLECTION")
        .eq("customer_parcel_details.destination_method", "nearest-hub");
      if (hubFilter) {
        query = query.ilike("destination_hub", `%${hubFilter}%`);
      }
    } else if (list === "hub") {
      query = query.or("source.eq.conductor,parcel_status.in.(Ready,AT_ORIGIN_HUB)");
    } else {
      query = query.eq("source", "conductor").eq("list_type", list);
    }
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapParcelRow);
  },

  /** Look up a single parcel by its parcel ID (case-insensitive). */
  async findParcelById(parcelId: string): Promise<ParcelRecord | null> {
    const { data, error } = await supabase
      .from("parcels")
      .select(PARCEL_SELECT)
      .ilike("id", parcelId.trim())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapParcelRow(data) : null;
  },

  /** Look up a parcel by its customer booking number (e.g. BB-2026-0501). */
  async lookupBooking(bookingNo: string): Promise<ParcelRecord | null> {
    const { data, error } = await supabase
      .from("parcels")
      .select(PARCEL_SELECT)
      .eq("booking_number", bookingNo.trim())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapParcelRow(data) : null;
  },

  /** Atomically accept a parcel at a hub via Postgres RPC (updates parcel, logs custody & timeline). */
  async acceptParcelAtHub(parcelId: string, hubId: string) {
    const { data, error } = await supabase.rpc("accept_parcel_at_hub", {
      p_parcel_id: parcelId,
      p_hub_id: hubId,
    });
    if (error) throw new Error(error.message);
    return data;
  },

  /** Verify receiver OTP via Postgres RPC and mark the parcel as delivered/collected. */
  async verifyReceiverOtp(parcelId: string, otp: string): Promise<{ success: boolean; message: string }> {
    const normalizedOtp = otp.trim();
    const otpPattern = new RegExp(`^[0-9]{${HUB_CONFIG.otpLength}}$`);
    if (!otpPattern.test(normalizedOtp)) {
      return { success: false, message: `OTP must contain exactly ${HUB_CONFIG.otpLength} digits.` };
    }
    const { error } = await supabase.rpc("verify_parcel_delivery", {
      p_parcel_id: parcelId,
      p_method: "OTP",
      p_otp: normalizedOtp,
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: `Parcel ${parcelId} verified and marked as Collected.` };
  },

  /** Fetch scheduled and active bus trips with their assigned bus and conductor. */
  async getTrips() {
    const { data, error } = await supabase
      .from("trips")
      .select("*, trip_assignments(buses(plate_number), profiles(display_name))")
      .order("departure_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Fetch all parcels currently assigned to a specific bus plate number. */
  async getParcelsByBus(busNumber: string): Promise<ParcelRecord[]> {
    const { data, error } = await supabase
      .from("parcels")
      .select(PARCEL_SELECT)
      .eq("bus_number", busNumber)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapParcelRow);
  },

  /** Count parcels in the Hub List vs. Conductor List for badge counters. */
  async getListCounts(source: "conductor" | "receiver") {
    const [hubRes, conductorRes] = await Promise.all([
      supabase
        .from("parcels")
        .select("id", { count: "exact", head: true })
        .or(`and(source.eq.${source},list_type.eq.hub),parcel_status.in.(Ready,AT_ORIGIN_HUB)`),
      supabase
        .from("parcels")
        .select("id", { count: "exact", head: true })
        .eq("source", source)
        .eq("list_type", "conductor"),
    ]);
    return {
      hub: hubRes.count ?? 0,
      conductor: conductorRes.count ?? 0,
    };
  },

  /** Fetch parcels booked by customers that are still awaiting drop-off at this hub. */
  async getAwaitingParcels(hubFilter?: string): Promise<ParcelRecord[]> {
    let query = supabase.from("parcels").select(PARCEL_SELECT).eq("parcel_status", "BOOKED");
    if (hubFilter) {
      query = query.ilike("origin_hub", `%${hubFilter}%`);
    }
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapParcelRow);
  },

  /** Fetch live summary counts for the 4 Hub Dashboard KPI cards. */
  async getDashboardCounts(hubFilter?: string) {
    let receivedQuery = supabase
      .from("parcels")
      .select("id", { count: "exact", head: true })
      .neq("parcel_status", "BOOKED");
    let readyQuery = supabase
      .from("parcels")
      .select("id", { count: "exact", head: true })
      .in("parcel_status", ["Ready", "AT_ORIGIN_HUB", "READY_FOR_COLLECTION"]);

    if (hubFilter) {
      receivedQuery = receivedQuery.ilike("origin_hub", `%${hubFilter}%`);
      readyQuery = readyQuery.or(`origin_hub.ilike.%${hubFilter}%,destination_hub.ilike.%${hubFilter}%`);
    }

    const [receivedRes, readyRes, incomingRes, outgoingRes] = await Promise.all([
      receivedQuery,
      readyQuery,
      supabase.from("trips").select("id", { count: "exact", head: true }).in("status", ["ON_ROUTE", "AT_HUB"]),
      supabase.from("trips").select("id", { count: "exact", head: true }).eq("status", "SCHEDULED"),
    ]);

    return {
      parcelsReceived: receivedRes.count ?? 0,
      readyForDispatch: readyRes.count ?? 0,
      incomingBuses: incomingRes.count ?? 0,
      outgoingBuses: outgoingRes.count ?? 0,
    };
  },

  /** Fetch the chronological tracking timeline events for a parcel. */
  async getParcelEvents(parcelId: string) {
    const { data, error } = await supabase
      .from("parcel_events")
      .select("*")
      .eq("parcel_id", parcelId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Fetch the latest parcel activity rows for the Dashboard recent activity table. */
  async getRecentParcelActivities(limit = 5) {
    const { data, error } = await supabase
      .from("parcel_events")
      .select("id, parcel_id, title, hub_code, status, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.parcel_id ?? row.id,
      route: row.hub_code ? `Hub ${row.hub_code}` : "Hub Update",
      activity: row.title,
      time: new Date(row.created_at).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      badgeClass:
        row.status === "Completed"
          ? "bg-[#ECFDF5] text-[#059669]"
          : "bg-[#FEF3C7] text-[#D97706]",
    }));
  },
};
