// Bus Management Login screen (Admin-provisioned accounts only — zero self-signup).
import { useState, type FormEvent } from "react";
import { Bus, Lock, Mail, MapPin, ShieldCheck } from "lucide-react";
import { Button, CustomerCareButton, PortalLogo } from "@busbox/ui";
import { signInBusOperator, type BusOperatorSession } from "../services/busAuth";

interface BusLoginPageProps {
  onLoginSuccess: (session: BusOperatorSession) => void;
  onForgotPassword: () => void;
  onCustomerCare: () => void;
}

export function BusLoginPage({
  onLoginSuccess,
  onForgotPassword,
  onCustomerCare,
}: BusLoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await signInBusOperator(email, password);
      onLoginSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Bus Management credentials.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen bg-white">
      {/* Left Red Brand Hero */}
      <div className="hidden w-5/12 flex-col justify-between bg-[#DC2626] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-1.5">
            <PortalLogo />
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight">
            Bus Management &amp; Inter-City Fleet Operations
          </h1>
          <p className="text-sm leading-relaxed text-red-100">
            Register route buses, manage parcel bay capacities, schedule departures, and assign verified conductors across Sri Lanka.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <Bus className="h-4 w-4 shrink-0" />
              <span>Fleet registration &amp; live parcel slot capacity</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>OpenStreetMap highway corridors &amp; stop schedules</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>NTC permit &amp; Admin-verified operator credentials</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-red-200">© 2026 BusBox Sri Lanka · Fleet Partner Portal</div>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-1 flex-col justify-between gap-6 p-6 pb-24 sm:px-12 sm:pt-10">
        <div className="flex justify-end">
          <span className="text-xl font-extrabold text-[#DC2626]">Bus Management</span>
        </div>

        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <PortalLogo />

          <h2 className="mt-6 text-2xl font-extrabold text-[#111827]">Welcome back</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Sign in with the Bus Management email and password created by BusBox Admin.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="bus-email" className="text-xs font-semibold text-[#374151]">
                Operator Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="bus-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@busbox.lk"
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="bus-password" className="text-xs font-semibold text-[#374151]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="cursor-pointer text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="bus-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>

            {error ? (
              <p role="alert" className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" disabled={submitting} className="mt-2 w-full py-3">
              {submitting ? "Signing in..." : "Sign In to Bus Management"}
            </Button>
          </form>
        </div>

        <div className="h-6" />
      </div>

      <CustomerCareButton onClick={onCustomerCare} />
    </div>
  );
}
