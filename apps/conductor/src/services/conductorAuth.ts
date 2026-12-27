// Uses Supabase Auth and the signed-in user's own RLS-protected profile.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const authConfigured = Boolean(url?.startsWith("https://") && key?.startsWith("sb_publishable_"));
export const sessionKey = "busbox.conductor.auth.v1";

/** Never show a previous conductor's preview receipts or support drafts to a new user. */
export function preparePreview(id: string) {
  const owner = "busbox.conductor.previewOwner";
  if (sessionStorage.getItem(owner) === id) return;
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith("busbox.conductor.") && key !== sessionKey) sessionStorage.removeItem(key);
  }
  sessionStorage.setItem(owner, id);
}

export interface ConductorSession {
  id: string;
  email: string;
  name: string;
  token: string;
  expiresAt: number;
}

/** Keep authorization headers on the configured project and never display raw server errors. */
async function request(path: string, method: string, body?: object, token?: string) {
  if (!authConfigured) throw new Error("Supabase is not configured.");
  const response = await fetch(new URL(path, url), {
    method, redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { apikey: key, "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error("Request failed");
  return response;
}

/** Verify the token with Auth; never trust a role or identity saved by the browser. */
async function verify(token: string): Promise<ConductorSession> {
  if (!token) throw new Error("Missing token");
  const user = await (await request("/auth/v1/user", "GET", undefined, token)).json();
  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const expiresAt = JSON.parse(atob(padded)).exp * 1000;
  if (!user.id || !user.email || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    throw new Error("Invalid session");
  }
  const path = "/rest/v1/profiles?select=id,display_name,role,active&id=eq." + encodeURIComponent(user.id);
  const [profile] = await (await request(path, "GET", undefined, token)).json();
  if (profile?.id !== user.id || profile.active !== true || profile.role !== "CONDUCTOR") {
    throw new Error("Conductor access required");
  }
  return { id: user.id, email: user.email, name: profile.display_name?.trim() || "Conductor", token, expiresAt };
}

/** End only this session, even if access to the conductor portal was denied. */
export async function revoke(token: string) {
  await request("/auth/v1/logout?scope=local", "POST", undefined, token).catch(() => undefined);
}

/** Keep only the short-lived access token, never passwords or refresh tokens. */
export async function signIn(email: string, password: string, remember: boolean) {
  const response = await request("/auth/v1/token?grant_type=password", "POST", {
    email: email.trim().toLowerCase(),
    password,
  });
  const { access_token: token } = await response.json();
  try {
    const session = await verify(token);
    clearSession();
    (remember ? localStorage : sessionStorage).setItem(sessionKey, token);
    return session;
  } catch {
    if (token) await revoke(token);
    throw new Error("Unable to verify an active conductor profile. Contact your administrator.");
  }
}

/** Discard saved credentials on sign-out or expiry. */
export function clearSession() {
  sessionStorage.removeItem(sessionKey);
  localStorage.removeItem(sessionKey);
}

/** Recheck the profile when a tab opens or a remembered login changes. */
export async function restoreSession() {
  const token = sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey);
  return token ? verify(token) : null;
}

/** The team's Reset Password email template must include the Supabase Token code. */
export async function requestRecovery(email: string) {
  await request("/auth/v1/recover", "POST", { email });
}

/** A recovery token can change a password but never opens the dashboard. */
export async function resetPassword(email: string, code: string, password: string) {
  const response = await request("/auth/v1/verify", "POST", { email, token: code, type: "recovery" });
  const { access_token: token } = await response.json();
  if (!token) throw new Error("Invalid recovery code");
  try {
    await verify(token);
    await request("/auth/v1/user", "PUT", { password }, token);
  } finally {
    await revoke(token);
  }
}
