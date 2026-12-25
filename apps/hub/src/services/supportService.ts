// Notifications and Complaints service for BusBox Hub Management.
import { supabase } from "./supabaseClient";
import { HUB_STATUS } from "../constants/hubConfig";

export const supportService = {
  /** Fetch hub operator notifications ordered by newest first. */
  async getNotifications() {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Fetch all complaints ordered by newest first. */
  async getComplaints() {
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Submit a new complaint to Supabase. */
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
