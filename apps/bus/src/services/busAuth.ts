// Authentication service for BusBox Bus Management enforcing Admin-provisioned BUS_OPERATOR accounts.
import { supabase } from "./busSupabase";

export interface BusOperatorSession {
  id: string;
  name: string;
  email: string;
  companyName: string;
  registrationNo?: string | null;
  ntcPermitNo?: string | null;
  approvalStatus: string;
}

/** Verifies an authenticated Supabase user holds an active BUS_OPERATOR (or ADMIN) profile and loads company details. */
async function resolveAuthorizedBusOperator(
  userId: string,
  email: string,
  metadata?: Record<string, unknown>
): Promise<BusOperatorSession> {
  if (!supabase) throw new Error("Supabase is not configured for Bus Management.");

  const { data: profile, error: profErr } = await supabase
    .from("profiles")
    .select("id, display_name, role, active")
    .eq("id", userId)
    .maybeSingle();

  if (profErr || !profile || !["BUS_OPERATOR", "ADMIN"].includes(profile.role)) {
    await supabase.auth.signOut();
    throw new Error("Bus Management access required. Accounts must be provisioned by BusBox Admin.");
  }

  if (!profile.active) {
    await supabase.auth.signOut();
    throw new Error("Your Bus Management account is suspended. Contact BusBox Admin.");
  }

  const { data: opRow } = await supabase
    .from("bus_operators")
    .select("company_name, registration_no, ntc_permit_no, approval_status")
    .eq("profile_id", userId)
    .maybeSingle();

  if (opRow && opRow.approval_status === "SUSPENDED") {
    await supabase.auth.signOut();
    throw new Error("Your bus operator company license is currently suspended by Admin.");
  }

  return {
    id: profile.id,
    name: profile.display_name || String(metadata?.display_name ?? "Bus Manager"),
    email,
    companyName:
      opRow?.company_name ||
      (typeof metadata?.companyName === "string" ? metadata.companyName : "Partner Bus Operator"),
    registrationNo: opRow?.registration_no ?? null,
    ntcPermitNo: opRow?.ntc_permit_no ?? null,
    approvalStatus: opRow?.approval_status ?? "APPROVED",
  };
}

/** Sign in an Admin-provisioned Bus Operator via Supabase Auth. */
export async function signInBusOperator(email: string, password: string): Promise<BusOperatorSession> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    throw new Error(error?.message || "Invalid email or password.");
  }
  return resolveAuthorizedBusOperator(
    data.user.id,
    data.user.email ?? email.trim().toLowerCase(),
    data.user.user_metadata as Record<string, unknown> | undefined
  );
}

/** Restore an existing verified Bus Operator session on page load. */
export async function restoreBusOperatorSession(): Promise<BusOperatorSession | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  try {
    return await resolveAuthorizedBusOperator(
      user.id,
      user.email ?? "",
      user.user_metadata as Record<string, unknown> | undefined
    );
  } catch {
    return null;
  }
}

/** Send a password reset link via Supabase Auth so Bus Managers can change their Admin-issued password. */
export async function requestBusPasswordReset(email: string): Promise<void> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new Error(error.message);
}

/** Sign out the current Bus Operator session. */
export async function signOutBusOperator(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}
