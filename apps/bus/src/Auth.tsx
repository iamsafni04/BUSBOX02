// Displays the four steps of the operator sign-in and recovery flow.
import { useId, useState, type FormEvent } from "react";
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

// Keep passwords hidden until the user asks to reveal the individual field.
function PasswordField({ label, name, autoComplete }: {
  label: string;
  name: "password" | "confirm";
  autoComplete: "current-password" | "new-password";
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="password-field relative mt-1.5">
        <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-[10px] text-slate-600 focus-visible:outline-2 focus-visible:outline-slate-500"
          onClick={() => setVisible(value => !value)}
        >
          <Icon size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// Use the URL to keep the correct form visible on back navigation.
export function Auth() {
  const { pathname, state } = useLocation();
  const step = steps.indexOf(pathname);
  const navigate = useNavigate();
  const [error, setError] = useState("");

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
            <p>{training ? "Local practice. Sign in as batticaloa@example.test for the depot dashboard or admin@busbox.lk for fleet admin. Use the password practice for either account." : instructions[step]}</p>
            {canChooseBackend && training && (
              <a className="text-xs font-semibold underline" href="/login?backend=supabase">
                Switch to team Supabase
              </a>
            )}

          </div>
          {step < 2 && (
            <label>
              Email Address
              <input
                name="email"
                type="email"
                required
                defaultValue={training ? "batticaloa@example.test" : live ? "" : account.email}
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
            <PasswordField
              label={step ? "New Password" : "Password"}
              name="password"
              autoComplete={step ? "new-password" : "current-password"}
            />
          )}
          {step === 3 && (
            <PasswordField label="Confirm Password" name="confirm" autoComplete="new-password" />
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
              (training ? "Do not use a real password." : null)}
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
        {live && <Link className="mode-link" to="/network">View bus network</Link>}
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
