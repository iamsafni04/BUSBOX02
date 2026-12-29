// Admin Portal Login screen matching Figma 01 — Admin Login (clean red hero + white card + Customer Care).
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, MapPin, Bus } from "lucide-react";
import { Button, CustomerCareButton, PortalLogo } from "@busbox/ui";

export interface DemoAdmin {
  name: string;
  email: string;
  password: string;
}

interface LoginPageProps {
  demoAccount?: DemoAdmin;
  onSignUp?: (account: DemoAdmin) => void;
  /** Live Supabase API login handler via apps/api. */
  onApiLogin?: (email: string, password: string) => Promise<{ ok: boolean; name?: string; error?: string }>;
  /** Called once the administrator submits valid sign-in credentials. */
  onLoginSuccess: (name: string) => void;
  /** Navigates to the Admin Forgot Password recovery screen. */
  onForgotPassword: () => void;
  /** Opens the shared 24/7 Customer Care support dialog. */
  onCustomerCare: () => void;
}

/**
 * Renders the BusBox Admin Login screen with no clutter badges and persistent bottom-right Customer Care.
 */
export function LoginPage({
  demoAccount,
  onApiLogin,
  onLoginSuccess,
  onForgotPassword,
  onCustomerCare,
}: LoginPageProps) {
  const [email, setEmail] = useState(demoAccount?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Authenticate against the shared Supabase API.
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const address = email.trim().toLowerCase();
    if (!onApiLogin) {
      setError("BusBox Shared API (localhost:4000) is offline. Start apps/api to sign in.");
      return;
    }
    setSubmitting(true);
    try {
      const apiRes = await onApiLogin(address, password);
      if (apiRes.ok) {
        onLoginSuccess(apiRes.name || "Ahamed");
        return;
      }
      setError(apiRes.error || "Invalid administrator credentials.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen bg-white">
      {/* Left Red Brand Hero Panel */}
      <div className="hidden w-5/12 flex-col justify-between bg-[#DC2626] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-1.5">
            <PortalLogo />
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight">
            Sri Lanka Inter-Route B2B Parcel Control
          </h1>
          <p className="text-sm leading-relaxed text-red-100">
            Monitor live inter-city buses, transfer hubs, parcel custody scans, conductor payouts, and road safety from one unified command portal.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Real-time Sri Lanka corridor map with directional bus GPS</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <Bus className="h-4 w-4 shrink-0" />
              <span>Full hub, route, fleet &amp; role governance across all 5 portals</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Signed QR custody verification &amp; 6-digit receiver OTP tracking</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-red-200">© 2026 BusBox Sri Lanka · Operations Control</div>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-1 flex-col justify-between gap-6 p-6 pb-24 sm:px-12 sm:pt-10">
        <div className="flex justify-end">
          <span className="text-xl font-extrabold text-[#DC2626]">Admin Portal</span>
        </div>

        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <PortalLogo />

          <h2 className="mt-6 text-2xl font-extrabold text-[#111827]">Welcome back</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Sign in with your verified BusBox Administrator account.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="text-xs font-semibold text-[#374151]">Administrator Email</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="admin-email"
                  autoComplete="username"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@busbox.lk"
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="admin-password" className="text-xs font-semibold text-[#374151]">Password</label>
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="admin-password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-10 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" variant="primary" disabled={submitting} className="mt-2 w-full py-3">
              {submitting ? "Signing in..." : "Sign In to Admin Portal"}
            </Button>
          </form>
        </div>

        <div className="h-6" />
      </div>

      {/* Mandatory Persistent Customer Care Pill */}
      <CustomerCareButton onClick={onCustomerCare} />
    </div>
  );
}
