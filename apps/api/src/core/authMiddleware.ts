// Express middleware that verifies Supabase Auth JWTs and enforces role-based access control (RBAC).
import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@busbox/database";
import { getSupabaseAdmin } from "./supabase.js";
import { isSupabaseConfigured } from "../config/env.js";

/** Authenticated operator context attached to req.busboxUser after token validation. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
}

declare global {
  namespace Express {
    interface Request {
      busboxUser?: AuthenticatedUser;
    }
  }
}

/**
 * Validates the Authorization: Bearer <supabase_access_token> header against Supabase Auth
 * and loads the user's authoritative role and active status from public.profiles.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      error: "SUPABASE_NOT_CONFIGURED",
      message: "Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in apps/api/.env to enable live API access.",
    });
    return;
  }

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "Missing Bearer access token." });
    return;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      res.status(401).json({ error: "INVALID_TOKEN", message: "Access token is invalid or expired." });
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, display_name, role, active")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      res.status(403).json({
        error: "PROFILE_NOT_FOUND",
        message: "Authenticated user has no provisioned BusBox profile.",
      });
      return;
    }

    if (!profile.active) {
      res.status(403).json({
        error: "ACCOUNT_SUSPENDED",
        message: "This BusBox account is suspended or banned.",
      });
      return;
    }

    req.busboxUser = {
      id: profile.id,
      email: authData.user.email || "",
      displayName: profile.display_name,
      role: profile.role as UserRole,
      active: profile.active,
    };
    next();
  } catch (err) {
    res.status(500).json({
      error: "AUTH_CHECK_FAILED",
      message: err instanceof Error ? err.message : "Authentication failed.",
    });
  }
}

/**
 * Restricts an API route to specific BusBox roles (e.g., requireRole("ADMIN")).
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.busboxUser;
    if (!user) {
      res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        error: "FORBIDDEN",
        message: `Role '${user.role}' is not permitted to access this endpoint.`,
      });
      return;
    }
    next();
  };
}
