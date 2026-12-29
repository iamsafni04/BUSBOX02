// Collects conductor credentials without storing the password.
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { checkLocalApi } from "../services/dashboardService";
import { Button } from "@busbox/ui";
import { Link, useLocation } from "react-router-dom";
import { authConfigured, signIn, type ConductorSession } from "../services/conductorAuth";
import { ConductorAuthLayout } from "./ConductorAuthLayout";

interface SignInPageProps {
  onSignIn: (session: ConductorSession) => void;
}

/** Only a verified active conductor may enter the portal. */
export function SignInPage({ onSignIn }: SignInPageProps) {
  const { search } = useLocation();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [apiNotice, setApiNotice] = useState("");

  // A local API outage should not block independent Supabase sign-in.
  useEffect(() => {
    const controller = new AbortController();
    checkLocalApi(controller.signal).then(message => {
      if (!controller.signal.aborted) setApiNotice(message);
    }).catch(() => {
      if (!controller.signal.aborted) setApiNotice("Shared API unavailable. Check the server and reload this page.");
    });
    return () => controller.abort();
  }, []);

  /** Submit once and keep the form available for retry on failure. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      onSignIn(await signIn(String(fields.get("email")).trim(), String(fields.get("password")), fields.has("remember")));
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith("Unable to verify")
        ? cause.message : "Sign-in failed. Check your credentials and connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConductorAuthLayout
      title="Log in"
      brandHeadline="Sri Lanka's Inter-Route B2B Parcel Network"
      brandDescription="Manage regional hubs, bus partners, tariffs, and live parcel movement."
      highlights={["Hub & Inter-City Route Governance", "Live Bus Fleet & Parcel Monitoring", "Role-Based Security Across All 5 Portals"]}
    >
      {authConfigured ? (
        <form className="sign-in-demo" onSubmit={handleSubmit}>
          {new URLSearchParams(search).get("passwordChanged") === "1" && <p role="status">Password updated. Sign in with your new password.</p>}
          <p className="sign-in-notice">Sign in with the conductor email and password created by BusBox Admin.</p>
          <div className="sign-in-field">
            <label htmlFor="sign-in-email">Email address</label>
            <input id="sign-in-email" name="email" type="email" autoComplete="username" required />
          </div>
          <div className="sign-in-field">
            <label htmlFor="sign-in-password">Password</label>
            <div style={{ position: "relative" }}>
              <input
                id="sign-in-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                style={{ width: "100%", paddingRight: "2.5rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  color: "#6B7280",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="sign-in-options">
            <label className="sign-in-remember">
              <input name="remember" type="checkbox" defaultChecked />
              Remember me
            </label>
            <Link className="sign-in-link" to="/forgot-password">Forgot password?</Link>
          </div>
          {apiNotice && <p className="trip-muted" role="status">{apiNotice}</p>}
          {error && <p className="recovery-error" role="alert">{error}</p>}
          <Button className="sign-in-submit" disabled={busy} type="submit">{busy ? "Signing in..." : "Sign in"}</Button>
        </form>
      ) : (
        <p className="sign-in-notice">Account sign-in is currently unavailable.</p>
      )}
      {import.meta.env.DEV && <Link className="sign-in-link" to="/preview/revenue">Preview revenue with sample data</Link>}
      {import.meta.env.DEV && <Link className="sign-in-link" to="/preview/support/notifications">Preview notifications, complaints and profile</Link>}
    </ConductorAuthLayout>
  );
}
