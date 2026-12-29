// Displays the four steps of the operator sign-in and recovery flow.
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bus, Eye, EyeOff, MapPin, Shield } from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import * as account from "./services/account";
import { canChooseBackend, live, signIn, training } from "./services/backend";
import { screens } from "./screens";

const steps = ["/login", "/forgot-password", "/verify-code", "/reset-password"];
const instructions = [
  "Sign in with your operator email and password to manage BusBox operations.",
  "Enter your registered operator email and we’ll send you a 6-digit recovery code.",
  "Enter the 6-digit code sent to your registered operator email.",
  "Use 8 or more characters, including a letter, a number and a symbol.",
];

// Use the URL to keep the correct form visible on back navigation.
export function Auth() {
  const { pathname, state } = useLocation();
  const step = steps.indexOf(pathname);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Validate each step before allowing the next recovery screen.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const address = String(data.get("email")).trim().toLowerCase();
    const password = String(data.get("password"));
    if (live) {
      setError("Signing in…");
      try {
        await signIn(address, password);
        navigate("/dashboard", { replace: true });
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Sign-in failed.");
      }
      return;
    }
    if (step === 0) {
      if (!account.login(address, password, data.has("remember")))
        return setError("Incorrect email or password.");
      navigate("/dashboard", { replace: true });
    } else if (step === 1) {
      if (address !== account.email)
        return setError("Enter the demo operator email.");
      navigate(steps[2], { state: "Demo code: " + account.requestCode() });
    } else if (step === 2) {
      if (!account.verify(String(data.get("code"))))
        return setError("Invalid code. Try again or request another code.");
      navigate(steps[3]);
    } else {
      if (!/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/.test(password))
        return setError(instructions[3]);
      if (password !== data.get("confirm"))
        return setError("Passwords do not match.");
      if (!account.reset(password))
        return setError("Start recovery again to verify your code.");
      navigate("/login", {
        state: "Password updated for this demo until refresh.",
      });
    }
  }

  return (
    <main className="auth">
      <section>
        <PortalLogo />
        <div>
          <h1>
            {step
              ? "Secure Operator Account Recovery"
              : "Sri Lanka’s Inter-Route B2B Parcel Network"}
          </h1>
          <p>
            {step
              ? "Reset your BusBox operator password using your registered email address."
              : "Manage buses, plan routes and assign conductors to scheduled trips across Sri Lanka."}
          </p>
          <span>
            <MapPin />{" "}
            {step
              ? "1. Enter your registered email address"
              : "Bus Registration & Capacity"}
          </span>
          <span>
            <Bus />{" "}
            {step
              ? "2. Verify with your 6-digit code"
              : "Routes, Stops & Timetables"}
          </span>
          <span>
            <Shield />{" "}
            {step
              ? "3. Create a new password"
              : "Trip Assignments & Live Locations"}
          </span>
        </div>
        <small>© 2026 BusBox Sri Lanka • Operator Control Portal</small>
      </section>
      <article>
        <h1>Bus Operation Portal</h1>
        <form className="panel grid gap-5" onSubmit={submit}>
          <PortalLogo />
          <div>
            <h1>{screens[pathname][0]}</h1>
            <p>{training ? "Local practice only · Use batticaloa@busbox.lk or colombo@busbox.lk or kandy@busbox.lk with password practice. Plates and staff are fictional." : instructions[step]}</p>
        {canChooseBackend && <a className="text-xs font-semibold underline" href={"/login?backend="+(training?"supabase":"local")}>
          {training?"Switch to team Supabase":"Switch to local practice"}
        </a>}

          </div>
          {step < 2 && (
            <label>
              Email Address
              <input
                name="email"
                type="email"
                required
                defaultValue={training ? "batticaloa@busbox.lk" : live ? "" : account.email}
              />
            </label>
          )}
          {step === 2 && (
            <label>
              Recovery Code
              <input
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                required
              />
            </label>
          )}
          {(step === 0 || step === 3) && (
            <label>
              {step ? "New Password" : "Password"}
              <div style={{ position: "relative" }}>
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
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
                    width: "auto",
                    cursor: "pointer",
                    color: "#6B7280",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          )}
          {step === 3 && (
            <label>
              Confirm Password
              <div style={{ position: "relative" }}>
                <input
                  name="confirm"
                  type={showConfirm ? "text" : "password"}
                  required
                  style={{ width: "100%", paddingRight: "2.5rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  style={{
                    position: "absolute",
                    right: "0.75rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    width: "auto",
                    cursor: "pointer",
                    color: "#6B7280",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          )}
          {live && !training && !step && <Link to={steps[1]}>Forgot password?</Link>}
          {!live && !step && (
            <div className="row">
              <label>
                <input type="checkbox" name="remember" defaultChecked />{" "}
                Remember me
              </label>
              <Link to={steps[1]}>Forgot password?</Link>
            </div>
          )}
          <small role="status" className="empty:hidden">
            {error ||
              state ||
              (training ? "Do not use a real password." : live ? "Supabase - Active operators only" : null)}
          </small>
          <button className="primary" disabled={error === "Signing in…"}>
            {
              [
                "Sign In to Operator Portal",
                "Send Recovery Code",
                "Verify Code",
                "Reset Password",
              ][step]
            }
          </button>
          {step === 2 && (
            <button
              type="button"
              onClick={() => setError("Demo code: " + account.requestCode())}
            >
              Resend code
            </button>
          )}
          {!!step && <Link to="/login">Back to login</Link>}
        </form>
        {live && <Link className="mode-link" to="/network">View network and SLTB timetables</Link>}
      </article>
      <CustomerCareButton
        onClick={() =>
          alert(
            live ? "Contact the team administrator for account help." : "Demo support • Use atheef@busbox.lk or choose Forgot password.",
          )
        }
      />
    </main>
  );
}
