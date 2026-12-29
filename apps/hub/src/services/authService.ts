// Authentication service for BusBox Hub Management (login, session check, password reset).
import { supabase } from "./supabaseClient";
import { HUB_CONFIG } from "../constants/hubConfig";

export interface HubUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  nicNumber?: string;
  address?: string;
  verificationStatus?: string;
  hubCode: string;
  hubName: string;
}

export const authService = {
  /** Check if a Supabase auth session is active. */
  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    const { error } = await supabase.auth.getSession();
    return error ? { connected: false, error: error.message } : { connected: true };
  },

  /** Sign in a Hub Operator using Supabase email/password authentication. */
  async login(email: string, password: string): Promise<HubUser> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);

    const userId = data.user?.id ?? HUB_CONFIG.operatorId;
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, phone, nic_number, address, verification_status")
      .eq("id", userId)
      .maybeSingle();

    const { data: membership } = await supabase
      .from("hub_memberships")
      .select("hubs(code, name)")
      .eq("operator_id", userId)
      .maybeSingle();

    const hub = Array.isArray(membership?.hubs) ? membership.hubs[0] : membership?.hubs;

    return {
      id: userId,
      name: profile?.display_name ?? data.user?.user_metadata?.name ?? email.split("@")[0],
      email: data.user?.email ?? email,
      phone: profile?.phone ?? undefined,
      nicNumber: profile?.nic_number ?? undefined,
      address: profile?.address ?? undefined,
      verificationStatus: profile?.verification_status ?? undefined,
      hubCode: hub?.code ?? data.user?.user_metadata?.hubCode ?? HUB_CONFIG.hubCode,
      hubName: hub?.name ?? data.user?.user_metadata?.hubName ?? HUB_CONFIG.hubName,
    };
  },

  /** Send a password reset email via Supabase Auth. */
  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },

  /** Update the signed-in operator's password via Supabase Auth. */
  async updatePassword(newPassword: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new Error("New password must be at least 6 characters.");
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  },

  /** Sign out the current Hub Operator from Supabase Auth. */
  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },
};
