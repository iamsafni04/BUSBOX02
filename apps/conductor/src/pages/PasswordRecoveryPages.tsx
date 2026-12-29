// Requests an emailed recovery code and exchanges it for a password update.
import { useState, type FormEvent } from "react";
import { BackIconButton, Button } from "@busbox/ui";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { requestRecovery, resetPassword } from "../services/conductorAuth";
import { ConductorAuthLayout } from "./ConductorAuthLayout";

/** Request recovery without revealing whether the email is registered. */
export function ForgotPasswordPage({ onRequest }: { onRequest: (email: string) => void }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = state?.returnTo === "/account" ? "/account" : "/sign-in";

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Keep the destination email in memory, never in the URL. */
  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    try {
      await requestRecovery(email);
      onRequest(email);
      navigate("/reset-password", { state: { returnTo } });
    } catch {
      setError("Could not request a code. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConductorAuthLayout
      recoveryStep="forgot" title="Forgot password?"
      brandHeadline="Conductor account recovery"
      brandDescription="Recover access to your BusBox account."
      highlights={["1. Enter the conductor email", "2. Check your email for a code", "3. Choose a new password"]}
    >
      <p className="sign-in-notice">If your account exists, you will receive an email.</p>
      <form className="recovery-form" onSubmit={sendCode}>
        <div className="recovery-field">
          <label htmlFor="recovery-email">Conductor email</label>
          <input id="recovery-email" type="email" name="email" autoComplete="email" required />
        </div>
        {error && <p role="alert" className="recovery-error">{error}</p>}
        <div className="recovery-actions">
          <BackIconButton ariaLabel={returnTo === "/account" ? "Back to account" : "Back to sign in"} onClick={() => navigate(returnTo)} />
          <Button className="sign-in-submit" type="submit" disabled={busy}>Send recovery code</Button>
        </div>
      </form>
    </ConductorAuthLayout>
  );
}

/** Supabase verifies the code before the password is updated. */
export function ResetPasswordPage({ email, onClear, onSuccess }: { email: string | null; onClear: () => void; onSuccess: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = state?.returnTo === "/account" ? "/account" : "/sign-in";
  const backLabel = returnTo === "/account" ? "Back to account" : "Back to sign in";

  /** Only submit matching passwords and a server-issued email code. */
  async function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email || busy) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (password.length < 8 || !password.trim()) {
      setError("Use at least eight characters.");
      return;
    }
    if (password !== fields.get("confirmPassword")) {
      setError("The passwords must match.");
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email, String(fields.get("code")), password);
      // Replace the reset route before clearing the session remounts the router.
      window.location.replace("/sign-in?passwordChanged=1");
      onSuccess();
    } catch {
      setError("Reset failed. Check the code, password and account access, or request another code.");
    } finally {
      setBusy(false);
    }
  }

  if (!email) return <Navigate replace to="/forgot-password" state={{ returnTo }} />;

  return (
    <ConductorAuthLayout
      recoveryStep="reset" title="Reset password"
      brandHeadline="Reset your conductor password"
      brandDescription="Use the recovery code sent to your email."
      highlights={["1. Enter the emailed recovery code", "2. Choose a new password", "3. Confirm the password"]}
    >
      <form className="recovery-form" autoComplete="off" onSubmit={submitReset} onChange={() => setError("")}>
        <div className="recovery-field">
          <label htmlFor="reset-code">Verification code</label>
          <input id="reset-code" name="code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} autoComplete="one-time-code" placeholder="Enter email code" required />
        </div>
        <div className="recovery-field">
          <label htmlFor="reset-password">New password</label>
          <input id="reset-password" name="password" type="password" minLength={8} maxLength={128} required />
        </div>
        <div className="recovery-field">
          <label htmlFor="reset-confirm">Confirm password</label>
          <input id="reset-confirm" name="confirmPassword" type="password" minLength={8} maxLength={128} required />
        </div>
        {error && <p className="recovery-error" role="alert">{error}</p>}
        <div className="recovery-actions">
          <BackIconButton ariaLabel="Back to forgot password" onClick={() => {
            onClear();
            navigate("/forgot-password", { state: { returnTo } });
          }} />
          <Button className="sign-in-submit" type="submit" disabled={busy}>Reset password</Button>
        </div>
        <Link className="sign-in-link recovery-return" to={returnTo} onClick={onClear}>{backLabel}</Link>
      </form>
    </ConductorAuthLayout>
  );
}
