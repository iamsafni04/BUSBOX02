// Previews password recovery without sending email or saving any passwords.
import { useState, type FormEvent } from "react";
import { BackIconButton, Button } from "@busbox/ui";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { DEMO_ACCOUNT_EMAIL } from "../services/conductorAccountService";
import { ConductorAuthLayout } from "./ConductorAuthLayout";

/** Starts a local recovery request using the sample account email. */
export function ForgotPasswordPage({ onRequest }: { onRequest: () => void }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = state?.returnTo === "/account" ? "/account" : "/sign-in";

  /** Opens the reset step with a new in-memory demo code. */
  function requestRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onRequest();
    navigate("/reset-password", { state: { returnTo } });
  }

  return (
    <ConductorAuthLayout
      recoveryStep="forgot" title="Forgot password?"
      brandHeadline="Conductor account recovery"
      brandDescription="Preview the BusBox password recovery flow."
      highlights={["1. Enter the conductor email", "2. Verify with a six-digit recovery code", "3. Choose a test password"]}
    >
      <p className="sign-in-notice">The recovery code appears in this browser.</p>
      <form className="recovery-form" onSubmit={requestRecovery}>
        <div className="recovery-field">
          <label htmlFor="recovery-email">Conductor email</label>
          <input id="recovery-email" type="email" defaultValue={DEMO_ACCOUNT_EMAIL} autoComplete="off" required />
        </div>
        <div className="recovery-actions">
          <BackIconButton ariaLabel={returnTo === "/account" ? "Back to account" : "Back to sign in"} onClick={() => navigate(returnTo)} />
          <Button className="sign-in-submit" type="submit">Generate recovery code</Button>
        </div>
      </form>
    </ConductorAuthLayout>
  );
}

/** Validates a single demo reset attempt and discards the sample password. */
export function ResetPasswordPage({ code, onClear }: { code: string | null; onClear: () => void }) {
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = state?.returnTo === "/account" ? "/account" : "/sign-in";
  const backLabel = returnTo === "/account" ? "Back to account" : "Back to sign in";

  /** Confirms the current recovery code and sample passwords without retaining them. */
  function resetSamplePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (fields.get("code") !== code) {
      setError("Enter the six-digit code shown above.");
      return;
    }
    const password = String(fields.get("password") ?? "");
    if (password.length < 8 || !password.trim()) {
      setError("Use at least eight characters.");
      return;
    }
    if (password !== fields.get("confirmPassword")) {
      setError("The passwords must match.");
      return;
    }
    event.currentTarget.reset();
    setCompleted(true);
    onClear();
  }

  if (!code && !completed) return <Navigate replace to="/forgot-password" state={{ returnTo }} />;

  return (
    <ConductorAuthLayout
      recoveryStep="reset" title="Reset password"
      brandHeadline="Reset your conductor password"
      brandDescription="Use the recovery code shown on this page."
      highlights={["1. Enter the six-digit recovery code", "2. Choose a test password", "3. Confirm the password"]}
    >
      {completed ? (
        <div className="recovery-form">
          <p className="recovery-success" role="status">Recovery preview complete. The password was discarded.</p>
          <Link className="sign-in-link recovery-return" to={returnTo} replace>{backLabel}</Link>
        </div>
      ) : (
        <>
          <p className="sign-in-notice">Use a test password for this preview.</p>
          <p className="recovery-code">Recovery code <output id="recovery-demo-code">{code}</output></p>
          <form className="recovery-form" autoComplete="off" onSubmit={resetSamplePassword} onChange={() => setError("")}>
            <div className="recovery-field">
              <label htmlFor="reset-code">Verification code</label>
              <input id="reset-code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="Enter six-digit code" required />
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
              <Button className="sign-in-submit" type="submit">Reset password</Button>
            </div>
            <Link className="sign-in-link recovery-return" to={returnTo} onClick={onClear}>{backLabel}</Link>
          </form>
        </>
      )}
    </ConductorAuthLayout>
  );
}
