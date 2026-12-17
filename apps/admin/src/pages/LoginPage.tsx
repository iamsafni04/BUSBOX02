// Admin Portal Login screen matching Figma 01 — Admin Login (clean red hero + white card + Customer Care).
import { useState, type FormEvent } from "react";
import { Lock, Mail, ShieldCheck, MapPin, Bus } from "lucide-react";
import { Button, CustomerCareButton, PortalLogo } from "@busbox/ui";

interface LoginPageProps {
  /** Called once the administrator submits valid sign-in credentials. */
  onLoginSuccess: () => void;
  /** Navigates to the Admin Forgot Password recovery screen. */
  onForgotPassword: () => void;
  /** Opens the shared 24/7 Customer Care support dialog. */
  onCustomerCare: () => void;
}

/**
 * Renders the BusBox Admin Login screen with no clutter badges and persistent bottom-right Customer Care.
 */
export function LoginPage({
  onLoginSuccess,
  onForgotPassword,
  onCustomerCare,
}: LoginPageProps) {
  const [email, setEmail] = useState("ahamed@busbox.lk");
  const [password, setPassword] = useState("BusBox@2026");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    onLoginSuccess();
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
              <span>Full hub, route, fleet & role governance across all 5 portals</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Signed QR custody verification & 6-digit receiver OTP tracking</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-red-200">© 2026 BusBox Sri Lanka · Operations Control</div>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-1 flex-col justify-between p-8 sm:p-12">
        <div className="flex justify-end">
          <span className="text-xl font-extrabold text-[#DC2626]">Admin Portal</span>
        </div>

        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <PortalLogo />

          <h2 className="mt-6 text-2xl font-extrabold text-[#111827]">Welcome back</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Sign in with your administrator email to access the BusBox network.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Administrator Email</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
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
                <label className="text-xs font-semibold text-[#374151]">Password</label>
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
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" className="mt-2 w-full py-3">
              Sign In to Admin Portal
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
