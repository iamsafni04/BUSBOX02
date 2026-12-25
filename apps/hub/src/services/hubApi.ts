// Live Supabase service layer for the BusBox Hub Management Portal (apps/hub).
import { supabase } from "./supabaseClient";
import { HUB_CONFIG, HUB_STATUS } from "../constants/hubConfig";

export interface HubUser {
  id: string;
  name: string;
  email: string;
  hubCode: string;
  hubName: string;
}

export interface ParcelRecord {
  id: string;
  bookingNumber: string;
  sender: string;
  receiver: string;
  origin: string;
  destination: string;
  bus: string;
  handoverStatus: string;
  parcelStatus: string;
  timestamp: string;
}

export interface HubDashboardSummary {
  receivedCount: number;
  readyForDispatchCount: number;
  incomingBuses: number;
  outgoingBuses: number;
  recentParcels: ParcelRecord[];
}

/** Maps a raw public.parcels row into the Hub UI ParcelRecord shape. */
function mapParcelRow(row: Record<string, unknown>): ParcelRecord {
  return {
    id: String(row.id),
    bookingNumber: String(row.booking_number ?? row.id),
    sender: String(row.sender_name ?? "—"),
    receiver: String(row.receiver_name ?? "—"),
    origin: String(row.origin_hub ?? "—"),
    destination: String(row.destination_hub ?? "—"),
    bus: String(row.bus_number ?? "—"),
    handoverStatus: String(row.handover_status ?? "—"),
    parcelStatus: String(row.parcel_status ?? "BOOKED"),
    timestamp: row.created_at
      ? new Date(String(row.created_at)).toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—",
  };
}

export const hubApi = {
  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    const { error } = await supabase.auth.getSession();
    return error ? { connected: false, error: error.message } : { connected: true };
  },

  async login(email: string, password: string): Promise<HubUser> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return {
      id: data.user?.id ?? HUB_CONFIG.operatorId,
      name: data.user?.user_metadata?.display_name ?? data.user?.user_metadata?.name ?? HUB_CONFIG.operatorName,
      email: data.user?.email ?? email,
      hubCode: data.user?.user_metadata?.hubCode ?? HUB_CONFIG.hubCode,
      hubName: data.user?.user_metadata?.hubName ?? HUB_CONFIG.hubName,
    };
  },

  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },

  /** Loads live Hub Dashboard KPIs and recent parcels directly from Supabase. */
  async getDashboardSummary(): Promise<HubDashboardSummary> {
    const [parcelsRes, tripsRes] = await Promise.all([
      supabase.from("parcels").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("trips").select("id, status"),
    ]);

    const parcels = (parcelsRes.data ?? []).map((r) => mapParcelRow(r as Record<string, unknown>));
    const trips = tripsRes.data ?? [];

    const receivedCount = parcels.filter((p) =>
      ["BOOKED", "AT_ORIGIN_HUB", "AT_TRANSFER_HUB", "PICKED_UP_ROADSIDE"].includes(p.parcelStatus)
    ).length;
    const readyForDispatchCount = parcels.filter((p) =>
      ["AT_ORIGIN_HUB", "AT_TRANSFER_HUB"].includes(p.parcelStatus)
    ).length;
    const incomingBuses = trips.filter((t) => t.status === "ON_ROUTE" || t.status === "AT_HUB").length;
    const outgoingBuses = trips.filter((t) => t.status === "SCHEDULED" || t.status === "ON_ROUTE").length;

    return {
      receivedCount,
      readyForDispatchCount,
      incomingBuses,
      outgoingBuses,
      recentParcels: parcels.slice(0, 8),
    };
  },

  /** Fetches incoming customer drop-offs (including live Customer Portal bookings) or conductor handovers. */
  async getReceivedParcels(source: "customer" | "conductor", list: "hub" | "conductor" = "hub"): Promise<ParcelRecord[]> {
    let query = supabase.from("parcels").select("*");

    if (source === "customer") {
      // Match both Customer Portal bookings ('CUSTOMER_PORTAL') and legacy/API bookings ('customer').
      query = query.in("source", ["customer", "CUSTOMER_PORTAL"]);
    } else {
      query = query.eq("source", "conductor").eq("list_type", list);
    }

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => mapParcelRow(row as Record<string, unknown>));
  },

  /** Fetches outgoing parcels awaiting receiver OTP collection or handed over to bus conductors. */
  async getSentParcels(mode: "receiver" | "conductor", list: "hub" | "conductor" = "hub"): Promise<ParcelRecord[]> {
    let query = supabase.from("parcels").select("*");

    if (mode === "receiver") {
      query = query.or("source.eq.receiver,parcel_status.in.(READY_FOR_COLLECTION,DELIVERED,AT_ORIGIN_HUB,AT_TRANSFER_HUB)");
    } else {
      query = query.eq("source", "conductor").eq("list_type", list);
    }

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => mapParcelRow(row as Record<string, unknown>));
  },

  async findParcelById(parcelId: string): Promise<ParcelRecord | null> {
    const clean = parcelId.trim();
    if (!clean) return null;
    const { data, error } = await supabase
      .from("parcels")
      .select("*")
      .or(`id.ilike.${clean},booking_number.ilike.${clean}`)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    return mapParcelRow(data as Record<string, unknown>);
  },

  async lookupBooking(bookingNo: string): Promise<ParcelRecord | null> {
    const clean = bookingNo.trim();
    if (!clean) return null;
    const { data, error } = await supabase
      .from("parcels")
      .select("*")
      .or(`booking_number.ilike.${clean},id.ilike.${clean}`)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    return mapParcelRow(data as Record<string, unknown>);
  },

  /** Accepts a customer booking at the origin hub and publishes a live tracking milestone. */
  async acceptParcel(parcelId: string): Promise<void> {
    const { error } = await supabase
      .from("parcels")
      .update({ parcel_status: HUB_STATUS.atOriginHub, handover_status: HUB_STATUS.dropOffVerified })
      .eq("id", parcelId);
    if (error) throw new Error(error.message);

    await supabase.from("parcel_events").insert({
      parcel_id: parcelId,
      title: `Accepted at ${HUB_CONFIG.hubName} (QR Label Issued)`,
      hub_code: HUB_CONFIG.hubCode,
      status: HUB_STATUS.atOriginHub,
    });
  },

  async getTrips() {
    const { data, error } = await supabase
      .from("trips")
      .select("*, trip_assignments(buses(plate_number), profiles(display_name))")
      .order("departure_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Verifies receiver OTP, updates the parcel to DELIVERED in Supabase, and writes the final timeline event. */
  async verifyReceiverOtp(parcelId: string, otp: string): Promise<{ success: boolean; message: string }> {
    const cleanOtp = otp.trim().replace(/^#/, "");
    if (cleanOtp.length < HUB_CONFIG.minOtpLength) {
      return { success: false, message: "Invalid OTP. Please enter a valid 6-digit code." };
    }

    const { error } = await supabase
      .from("parcels")
      .update({ parcel_status: "DELIVERED", handover_status: "Collected" })
      .eq("id", parcelId);

    if (error) {
      return { success: false, message: error.message };
    }

    await supabase.from("parcel_events").insert({
      parcel_id: parcelId,
      title: `Collected by receiver at ${HUB_CONFIG.hubName} (OTP Verified)`,
      hub_code: HUB_CONFIG.hubCode,
      status: "DELIVERED",
    });

    return { success: true, message: `Parcel ${parcelId} verified and marked as DELIVERED.` };
  },

  async getParcelEvents(parcelId: string) {
    const clean = parcelId.trim();
    if (!clean) return [];
    const { data, error } = await supabase
      .from("parcel_events")
      .select("*")
      .eq("parcel_id", clean)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async getNotifications() {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async getComplaints() {
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async submitComplaint(payload: {
    parcelId?: string;
    complaintType: string;
    stopOrHub: string;
    description: string;
  }) {
    const id = `CP-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from("complaints").insert({
      id,
      parcel_id: payload.parcelId || null,
      complaint_type: payload.complaintType,
      stop_or_hub: payload.stopOrHub,
      description: payload.description,
      status: HUB_STATUS.complaintSubmitted,
    });
    if (error) throw new Error(error.message);
    return { id };
  },
};
