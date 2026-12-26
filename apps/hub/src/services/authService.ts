// Authentication service for BusBox Hub Management enforcing Admin-provisioned HUB_OPERATOR accounts.
import { supabase } from "./supabaseClient";
import { HUB_CONFIG } from "../constants/hubConfig";

export interface HubUser {
  id: string;
  name: string;
  email: string;
  hubId?: string;
  hubCode: string;
  hubName: string;
}

/** Verifies that an authenticated Supabase user holds an active HUB_OPERATOR (or ADMIN) profile and resolves their assigned hub. */
async function resolveAuthorizedHubUser(userId: string, email: string, metadata?: Record<string, unknown>): Promise<HubUser> {
  const { data: profile, error: profErr } = await supabase
    .from("profiles")
    .select("id, display_name, role, active")
    .eq("id", userId)
    .maybeSingle();

  if (profErr || !profile || !["HUB_OPERATOR", "ADMIN"].includes(profile.role)) {
    await supabase.auth.signOut();
    throw new Error("Hub Operator access required. Accounts must be provisioned by BusBox Admin.");
  }

  if (!profile.active) {
    await supabase.auth.signOut();
    throw new Error("Your Hub Operator account is suspended. Contact BusBox Admin.");
  }

  // Load the operator's assigned regional hub from public.hub_memberships -> public.hubs.
  const { data: membership } = await supabase
    .from("hub_memberships")
    .select("hub_id, hubs(id, code, name)")
    .eq("operator_id", userId)
    .limit(1)
    .maybeSingle();

  const hubJoin = membership?.hubs as
    | { id?: string; code?: string; name?: string }
    | Array<{ id?: string; code?: string; name?: string }>
    | null
    | undefined;
  const assignedHub = Array.isArray(hubJoin) ? hubJoin[0] : hubJoin;

  return {
    id: profile.id,
    name: profile.display_name || String(metadata?.display_name ?? metadata?.name ?? HUB_CONFIG.operatorName),
    email,
    hubId: assignedHub?.id ?? (typeof metadata?.hubId === "string" ? metadata.hubId : undefined),
    hubCode: assignedHub?.code ?? (typeof metadata?.hubCode === "string" ? metadata.hubCode : HUB_CONFIG.hubCode),
    hubName: assignedHub?.name ?? (typeof metadata?.hubName === "string" ? metadata.hubName : HUB_CONFIG.hubName),
  };
}

export const authService = {
  /** Check if a Supabase auth session is active. */
  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    const { error } = await supabase.auth.getSession();
    return error ? { connected: false, error: error.message } : { connected: true };
  },

  /** Sign in an Admin-provisioned Hub Operator using Supabase email/password authentication. */
  async login(email: string, password: string): Promise<HubUser> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) throw new Error(error?.message || "Invalid email or password.");
    return resolveAuthorizedHubUser(
      data.user.id,
      data.user.email ?? email.trim().toLowerCase(),
      data.user.user_metadata as Record<string, unknown> | undefined
    );
  },

  /** Restore a verified Hub Operator session if the browser already holds a valid Supabase token. */
  async getCurrentUser(): Promise<HubUser | null> {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    try {
      return await resolveAuthorizedHubUser(
        user.id,
        user.email ?? "",
        user.user_metadata as Record<string, unknown> | undefined
      );
    } catch {
      return null;
    }
  },

  /** Sign out the current Hub Operator session. */
  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },

  /** Send a password reset email via Supabase Auth so staff can change their Admin-issued password. */
  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) throw new Error(error.message);
  },
};
