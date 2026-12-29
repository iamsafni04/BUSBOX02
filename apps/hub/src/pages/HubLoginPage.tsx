import { useState } from "react";
import { Bus, Eye, EyeOff, Headphones, MapPin, ShieldCheck } from "lucide-react";
import busboxLogo from "../../../../packages/ui/src/assets/busbox-logo.png";
import { hubApi, type HubUser } from "../services/hubApi";

interface HubLoginPageProps {
  onLoginSuccess?: (user: HubUser) => void;
  onForgotPassword?: () => void;
}

export function HubLoginPage({ onLoginSuccess, onForgotPassword }: HubLoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await hubApi.login(email.trim(), password);
      if (onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Left Red Panel */}
      <div className="hidden w-[40%] flex-col justify-between bg-[#DC2626] p-10 text-white lg:flex">
        {/* Top Brand */}
        <div className="flex items-center gap-3">
          <img src={busboxLogo} alt="BusBox" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-xl font-extrabold tracking-tight">BusBox</span>
        </div>

        {/* Middle Content */}
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Hub Management</h1>
          <p className="mt-2 text-sm text-white/85">Hub parcels, QR labels &amp; bus dispatch.</p>

          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <MapPin className="h-4 w-4 shrink-0 text-white/90" />
              <span>Receive and Verify Parcels</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <Bus className="h-4 w-4 shrink-0 text-white/90" />
              <span>Track Incoming and Outgoing Buses</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xs">
              <ShieldCheck className="h-4 w-4 shrink-0 text-white/90" />
              <span>Coordinate Dispatch and Collection</span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <p className="text-xs text-white/75">© 2026 BusBox Hub Operations • Sri Lanka</p>
      </div>

      {/* Right White Panel */}
      <div className="relative flex flex-1 flex-col items-center justify-center bg-[#FFFFFF] px-6 py-10">
        {/* Top-Right Portal Label */}
        <div className="absolute right-8 top-6">
          <span className="text-lg font-extrabold text-[#DC2626]">Hub Portal</span>
        </div>

        {/* Login Card */}
        <div className="w-full max-w-[440px] rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-lg shadow-black/5">
          <div className="flex items-center gap-2.5">
            <img src={busboxLogo} alt="BusBox" className="h-8 w-8 rounded-lg object-contain" />
            <span className="text-base font-extrabold text-[#111827]">BusBox</span>
          </div>

          <h2 className="mt-5 text-2xl font-extrabold text-[#0F172A]">Welcome back</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Sign in with the Hub Operator email and password created by BusBox Admin.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hub.manager@busbox.lk"
                className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827]">Password</label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] py-2.5 pr-10 pl-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:bg-white focus:outline-none"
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

            <div className="flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#374151]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D1D5DB] accent-[#B91C1C]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={onForgotPassword}
                className="text-xs font-semibold text-[#B91C1C] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-xl bg-[#B91C1C] py-3 text-sm font-bold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
            >
              {isSubmitting ? "Signing In..." : "Sign In to Hub Portal"}
            </button>
          </form>
        </div>

        {/* Bottom-Right Customer Care Pill */}
        <button
          type="button"
          className="fixed bottom-6 right-6 inline-flex items-center gap-2.5 rounded-full border border-[#FEE2E2] bg-white px-4 py-2 text-xs font-bold text-[#111827] shadow-md transition hover:bg-[#FEF2F2]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DC2626] text-white">
            <Headphones className="h-3.5 w-3.5" />
          </span>
          <span>Customer Care</span>
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
        </button>
      </div>
    </div>
  );
}
