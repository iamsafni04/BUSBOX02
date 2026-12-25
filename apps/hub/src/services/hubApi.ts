// In-memory mock backend service for BusBox Hub Management.
// Later, replace the body of each function with Supabase queries.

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
  sender: string;
  receiver: string;
  origin: string;
  destination: string;
  bus: string;
  handoverStatus: string;
  parcelStatus: string;
  timestamp: string;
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
      name: data.user?.user_metadata?.name ?? HUB_CONFIG.operatorName,
      email: data.user?.email ?? email,
      hubCode: data.user?.user_metadata?.hubCode ?? HUB_CONFIG.hubCode,
      hubName: data.user?.user_metadata?.hubName ?? HUB_CONFIG.hubName,
    };
  },

  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },

  async getReceivedParcels(source: "customer" | "conductor", list: "hub" | "conductor" = "hub"): Promise<ParcelRecord[]> {
    let query = supabase
      .from("parcels")
      .select("*")
      .eq("source", source);

    if (source === "conductor") {
      query = query.eq("list_type", list);
    }

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id,
      sender: row.sender_name,
      receiver: row.receiver_name,
      origin: row.origin_hub,
      destination: row.destination_hub,
      bus: row.bus_number ?? "—",
      handoverStatus: row.handover_status,
      parcelStatus: row.parcel_status,
      timestamp: new Date(row.created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
  },

  async getSentParcels(mode: "receiver" | "conductor", list: "hub" | "conductor" = "hub"): Promise<ParcelRecord[]> {
    let query = supabase
      .from("parcels")
      .select("*")
      .eq("source", mode === "receiver" ? "receiver" : "conductor");

    if (mode === "conductor") {
      query = query.eq("list_type", list);
    }

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id,
      sender: row.sender_name,
      receiver: row.receiver_name,
      origin: row.origin_hub,
      destination: row.destination_hub,
      bus: row.bus_number ?? "—",
      handoverStatus: row.handover_status,
      parcelStatus: row.parcel_status,
      timestamp: new Date(row.created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
  },

  async findParcelById(parcelId: string): Promise<ParcelRecord | null> {
    const { data, error } = await supabase
      .from("parcels")
      .select("*")
      .ilike("id", parcelId.trim())
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    return {
      id: data.id,
      sender: data.sender_name,
      receiver: data.receiver_name,
      origin: data.origin_hub,
      destination: data.destination_hub,
      bus: data.bus_number ?? "—",
      handoverStatus: data.handover_status,
      parcelStatus: data.parcel_status,
      timestamp: new Date(data.created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  },

  async lookupBooking(bookingNo: string): Promise<ParcelRecord | null> {
    const { data, error } = await supabase
      .from("parcels")
      .select("*")
      .eq("booking_number", bookingNo.trim())
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    return {
      id: data.id,
      sender: data.sender_name,
      receiver: data.receiver_name,
      origin: data.origin_hub,
      destination: data.destination_hub,
      bus: data.bus_number ?? "—",
      handoverStatus: data.handover_status,
      parcelStatus: data.parcel_status,
      timestamp: new Date(data.created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  },

  async acceptParcel(parcelId: string): Promise<void> {
    const { error } = await supabase
      .from("parcels")
      .update({ parcel_status: "AT_ORIGIN_HUB", handover_status: "Drop-off Verified" })
      .eq("id", parcelId);
    if (error) throw new Error(error.message);
  },

  async getTrips() {
    const { data, error } = await supabase
      .from("trips")
      .select("*, trip_assignments(buses(plate_number), profiles(display_name))")
      .order("departure_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async verifyReceiverOtp(parcelId: string, otp: string): Promise<{ success: boolean; message: string }> {
    if (otp.trim().length < 4) {
      return { success: false, message: "Invalid OTP. Please enter a valid code." };
    }
    const { error } = await supabase.rpc("verify_parcel_delivery", {
      p_parcel_id: parcelId,
      p_method: "OTP",
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: `Parcel ${parcelId} verified and marked as Collected.` };
  },

  async acceptParcelAtHub(parcelId: string, hubId: string) {
    const { data, error } = await supabase.rpc("accept_parcel_at_hub", {
      p_parcel_id: parcelId,
      p_hub_id: hubId,
    });
    if (error) throw new Error(error.message);
    return data;
  },

  async getParcelEvents(parcelId: string) {
    const { data, error } = await supabase
      .from("parcel_events")
      .select("*")
      .eq("parcel_id", parcelId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async getParcelsByBus(busNumber: string): Promise<ParcelRecord[]> {
    const { data, error } = await supabase
      .from("parcels")
      .select("*")
      .eq("bus_number", busNumber)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      sender: row.sender_name,
      receiver: row.receiver_name,
      origin: row.origin_hub,
      destination: row.destination_hub,
      bus: row.bus_number ?? "—",
      handoverStatus: row.handover_status,
      parcelStatus: row.parcel_status,
      timestamp: new Date(row.created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
  },

  async getListCounts(source: "conductor" | "receiver") {
    const [hubRes, conductorRes] = await Promise.all([
      supabase.from("parcels").select("id", { count: "exact", head: true }).eq("source", source).eq("list_type", "hub"),
      supabase.from("parcels").select("id", { count: "exact", head: true }).eq("source", source).eq("list_type", "conductor"),
    ]);
    return {
      hub: hubRes.count ?? 0,
      conductor: conductorRes.count ?? 0,
    };
  },

  async getDashboardCounts() {
    const [receivedRes, readyRes, incomingRes, outgoingRes] = await Promise.all([
      supabase.from("parcels").select("id", { count: "exact", head: true }),
      supabase.from("parcels").select("id", { count: "exact", head: true }).eq("parcel_status", "Ready"),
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
