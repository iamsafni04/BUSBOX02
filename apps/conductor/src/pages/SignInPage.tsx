// Renders the Conductor sign-in screen and offers local demo access in development.
import type { FormEvent } from "react";
import { Button } from "@busbox/ui";
import { Link } from "react-router-dom";
import { isDemoAuthEnabled } from "../services/demoAuth";
import { ConductorAuthLayout } from "./ConductorAuthLayout";

interface SignInPageProps {
  onSignIn: (remember: boolean) => void;
}

/** Shows the preview sign-in form and opens the dashboard after form validation. */
export function SignInPage({ onSignIn }: SignInPageProps) {
  /** Starts the preview session using only the selected persistence option. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onSignIn(fields.has("remember"));
  }

  return (
    <ConductorAuthLayout
      title="Log in"
      brandHeadline="Sri Lanka's Inter-Route B2B Parcel Network"
      brandDescription="Manage regional hubs, bus partners, tariffs, and live parcel movement."
      highlights={["Hub & Inter-City Route Governance", "Live Bus Fleet & Parcel Monitoring", "Role-Based Security Across All 5 Portals"]}
    >
      {isDemoAuthEnabled ? (
        <form className="sign-in-demo" onSubmit={handleSubmit}>
          <p className="sign-in-notice">Local preview. Use a test email and a password of at least 8 characters.</p>
          <div className="sign-in-field">
            <label htmlFor="sign-in-email">Email address</label>
            <input id="sign-in-email" type="email" autoComplete="off" required />
          </div>
          <div className="sign-in-field">
            <label htmlFor="sign-in-password">Password</label>
            <input id="sign-in-password" type="password" autoComplete="new-password" minLength={8} required />
          </div>
          <div className="sign-in-options">
            <label className="sign-in-remember">
              <input name="remember" type="checkbox" defaultChecked />
              Remember me
            </label>
            <Link className="sign-in-link" to="/forgot-password">Forgot password?</Link>
          </div>
          <Button className="sign-in-submit" type="submit">Sign in</Button>
        </form>
      ) : (
        <p className="sign-in-notice">Account sign-in is currently unavailable.</p>
      )}
    </ConductorAuthLayout>
  );
}
