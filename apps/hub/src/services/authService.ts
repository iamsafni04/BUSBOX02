// Authentication service for BusBox Hub Management (login, session check, password reset).
import { supabase } from "./supabaseClient";
import { HUB_CONFIG } from "../constants/hubConfig";

// Profile and assigned-hub information used by authenticated Hub pages.
export interface HubUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  nicNumber?: string;
  address?: string;
  verificationStatus?: string;
  hubId?: string;
  hubCode: string;
  hubName: string;
}

// Preferences saved for one Hub operator.
export interface HubOperatorPreferences {
  labelSize: string;
  incomingAlerts: boolean;
  handoverAlerts: boolean;
  exceptionAlerts: boolean;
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
    if (!data.user) throw new Error("Authentication succeeded without returning a user.");

    const userId = data.user.id;
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, phone, nic_number, address, verification_status")
      .eq("id", userId)
      .maybeSingle();

    const { data: membership } = await supabase
      .from("hub_memberships")
      .select("hub_id, hubs(code, name)")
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
      hubId: membership?.hub_id ?? undefined,
      hubCode: hub?.code ?? "—",
      hubName: hub?.name ?? "Unassigned Hub",
    };
  },

  /** Sign out the current Hub operator from Supabase Auth. */
  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  /** Send a password reset email via Supabase Auth. */
  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },

  /** Update the signed-in Hub Operator's password. */
  async updatePassword(newPassword: string): Promise<void> {
    const password = newPassword.trim();
    if (password.length < 8) {
      throw new Error("The new password must be at least 8 characters.");
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  },

  /** Update the signed-in Hub Operator's display name in the profile table. */
  async updateOperatorName(userId: string, operatorName: string): Promise<void> {
    const name = operatorName.trim();
    if (!userId.trim()) throw new Error("A signed-in operator is required.");
    if (!name) throw new Error("Operator name is required.");

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name })
      .eq("id", userId);
    if (error) throw new Error(error.message);
  },

  /** Load this operator's printer and notification preferences. */
  async getOperatorPreferences(userId: string): Promise<HubOperatorPreferences> {
    if (!userId.trim()) throw new Error("A signed-in operator is required.");

    const { data, error } = await supabase
      .from("hub_operator_settings")
      .select("label_size, incoming_alerts, handover_alerts, exception_alerts")
      .eq("profile_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);

    return {
      labelSize: data?.label_size ?? "100mm × 100mm (Thermal)",
      incomingAlerts: data?.incoming_alerts ?? true,
      handoverAlerts: data?.handover_alerts ?? true,
      exceptionAlerts: data?.exception_alerts ?? true,
    };
  },

  /** Create or update this operator's printer and notification preferences. */
  async saveOperatorPreferences(
    userId: string,
    preferences: HubOperatorPreferences
  ): Promise<void> {
    if (!userId.trim()) throw new Error("A signed-in operator is required.");

    const allowedLabelSizes = ["100mm × 100mm (Thermal)", "A4 (4 Labels per Sheet)"];
    if (!allowedLabelSizes.includes(preferences.labelSize)) {
      throw new Error("Select a valid QR label print format.");
    }

    const { error } = await supabase.from("hub_operator_settings").upsert(
      {
        profile_id: userId,
        label_size: preferences.labelSize,
        incoming_alerts: preferences.incomingAlerts,
        handover_alerts: preferences.handoverAlerts,
        exception_alerts: preferences.exceptionAlerts,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "profile_id" }
    );
    if (error) throw new Error(error.message);
  },
};
