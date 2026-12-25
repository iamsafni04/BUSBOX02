// Authentication service for BusBox Hub Management (login, session check, password reset).
import { supabase } from "./supabaseClient";
import { HUB_CONFIG } from "../constants/hubConfig";

export interface HubUser {
  id: string;
  name: string;
  email: string;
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
    return {
      id: data.user?.id ?? HUB_CONFIG.operatorId,
      name: data.user?.user_metadata?.name ?? HUB_CONFIG.operatorName,
      email: data.user?.email ?? email,
      hubCode: data.user?.user_metadata?.hubCode ?? HUB_CONFIG.hubCode,
      hubName: data.user?.user_metadata?.hubName ?? HUB_CONFIG.hubName,
    };
  },

  /** Send a password reset email via Supabase Auth. */
  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
  },
};
