//  Corporate Business Login
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthCardFooter } from "../../components/auth/AuthCardFooter";
import { useAuth } from "../../context/AuthContext";
import businessImg from "../../assets/auth/illustration-business-account-lg.svg";
import checkIcon from "../../assets/auth/icon-check.svg";
import arrowLeftIcon from "../../assets/auth/icon-arrow-left-red.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// ShowsCorporate B2B login form with left panel
export function CorporateLoginPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const { signInCorporate } = useAuth();
  //  for business email/phone, password, remember-me toggle, and validation error.
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Validate required credentials before goingthe Customer Dashboard.
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError("Please enter your phone number or business email and password.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await signInCorporate(identifier, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      heroTitle="Send & Track B2B Parcels Across Sri Lanka"
      onCustomerCareClick={onCustomerCareClick}
    >
      <form onSubmit={handleLogin} className="space-y-5">
        <div className="relative space-y-2.5">
          <PortalLogo />
          <h2 className="text-3xl font-bold text-[#111827]">
            Corporate business login
          </h2>
          <p className="text-sm text-[#6B7280]">
            Sign in with your phone number or business email.
          </p>
          <img
            src={businessImg}
            alt=""
            className="absolute top-0 right-0 h-12 w-14 object-contain"
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="corp-id" className="block text-xs font-semibold text-[#111827]">
              Phone number or email
            </label>
            <input
              id="corp-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter phone number or business email"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="corp-password" className="block text-xs font-semibold text-[#111827]">
              Password
            </label>
            <div className="relative">
              <input
                id="corp-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white pr-10 pl-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setRememberMe(!rememberMe)}
            className="flex cursor-pointer items-center gap-2"
          >
            <span
              className={`flex h-4.5 w-4.5 items-center justify-center rounded border ${
                rememberMe ? "border-[#DC2626] bg-[#DC2626]" : "border-[#D1D5DB] bg-white"
              }`}
            >
              {rememberMe && <img src={checkIcon} alt="" className="h-2.5 w-2.5" />}
            </span>
            <span className="text-xs font-medium text-[#111827]">Remember me</span>
          </button>

          <Link to="/forgot-password" className="text-xs font-semibold text-[#DC2626] hover:underline">
            Forgot password?
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            title="Change account type"
            className="flex h-13 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:border-[#DC2626]"
          >
            <img src={arrowLeftIcon} alt="Back" className="h-5 w-5" />
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="h-13 flex-1 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </div>

        <AuthCardFooter />
      </form>
    </AuthLayout>
  );
}