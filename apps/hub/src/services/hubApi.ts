// In-memory mock backend service for BusBox Hub Management.
// Later, replace the body of each function with Supabase queries.

import { supabase } from "./supabaseClient";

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

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const receivedCustomerStore: ParcelRecord[] = [
  { id: "BBX-90421", sender: "Kasun Perera", receiver: "Amal Fernando", origin: "CMB-01", destination: "KDY-01", bus: "CP-3310", handoverStatus: "Drop-off Verified", parcelStatus: "Ready", timestamp: "16 Dec 2026, 09:15" },
  { id: "BBX-90420", sender: "Nimali Silva", receiver: "Sahan Jayawardena", origin: "CMB-01", destination: "GAL-01", bus: "SP-5621", handoverStatus: "Drop-off Verified", parcelStatus: "Pending Check", timestamp: "16 Dec 2026, 08:50" },
];

const receivedConductorHubStore: ParcelRecord[] = [
  { id: "BBX-90419", sender: "Imal Kumara", receiver: "Ruwani Tennakoon", origin: "Kurunegala", destination: "Matara", bus: "NB-4412", handoverStatus: "Confirmed", parcelStatus: "Pending Check", timestamp: "15 Dec 2026, 15:25" },
  { id: "BBX-90417", sender: "Dilan Rathnayake", receiver: "Sachi Madushani", origin: "Kandy", destination: "Negombo", bus: "NB-3826", handoverStatus: "Confirmed", parcelStatus: "Ready", timestamp: "15 Dec 2026, 15:12" },
  { id: "BBX-90412", sender: "Mihini Abeyratne", receiver: "Kavindu Lokuge", origin: "Galle", destination: "Ratnapura", bus: "NC-5178", handoverStatus: "Confirmed", parcelStatus: "Held at Hub", timestamp: "15 Dec 2026, 14:38" },
];

const receivedConductorTransitStore: ParcelRecord[] = [
  { id: "BBX-90431", sender: "Tharindu Bandara", receiver: "Dilani Perera", origin: "Jaffna", destination: "CMB-01", bus: "WP-7731", handoverStatus: "In Transit (Conductor)", parcelStatus: "In Transit (Conductor)", timestamp: "16 Dec 2026, 10:05" },
  { id: "BBX-90430", sender: "Chamara Wijesinghe", receiver: "Nuwantha Silva", origin: "Galle", destination: "CMB-01", bus: "SP-8820", handoverStatus: "In Transit (Conductor)", parcelStatus: "In Transit (Conductor)", timestamp: "16 Dec 2026, 09:40" },
];

export const hubApi = {
  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    const { error } = await supabase.auth.getSession();
    return error ? { connected: false, error: error.message } : { connected: true };
  },

  async login(email: string, password: string): Promise<HubUser> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return {
      id: data.user?.id ?? "hub-op-01",
      name: data.user?.user_metadata?.name ?? "Amna",
      email: data.user?.email ?? email,
      hubCode: data.user?.user_metadata?.hubCode ?? "CMB-01",
      hubName: data.user?.user_metadata?.hubName ?? "Colombo Central Hub",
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

  async verifyReceiverOtp(parcelId: string, otp: string): Promise<{ success: boolean; message: string }> {
    if (otp.trim().length < 4) {
      return { success: false, message: "Invalid OTP. Please enter a valid code." };
    }
    return { success: true, message: `Parcel ${parcelId} verified and marked as Collected.` };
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
      status: "Submitted",
    });
    if (error) throw new Error(error.message);
    return { id };
  },
};
