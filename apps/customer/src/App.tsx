// Root router for the BusBox Customer & Live Tracking Portal (owned by Zuha / Maryam).
import { useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  User,
  X,
} from "lucide-react";
import {
  KpiCard,
  LiveBusMarker,
  PortalLayout,
  type SidebarNavItem,
  type TopbarQuickAction,
} from "@busbox/ui";
import { CustomerLoginPage } from "./pages/auth/CustomerLoginPage";
import { IndividualLoginPage } from "./pages/auth/IndividualLoginPage";
import { CorporateLoginPage } from "./pages/auth/CorporateLoginPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { SignUpAccountTypePage } from "./pages/auth/SignUpAccountTypePage";
import { IndividualSignUpPage } from "./pages/auth/IndividualSignUpPage";
import { CorporateSignUpPage } from "./pages/auth/CorporateSignUpPage";
/**
 * Starter Customer Dashboard shell shown after signing in (we will upgrade this in Section 04).
 */
function CustomerDashboardPlaceholder({
  onCustomerCareClick,
}: {
  onCustomerCareClick: () => void;
}) {
  const navigate = useNavigate();

  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "new-booking", label: "New Booking", icon: <Plus className="h-5 w-5" /> },
    { id: "my-parcels", label: "My Parcels", icon: <Package className="h-5 w-5" /> },
    { id: "live-tracking", label: "Live Tracking", icon: <MapPin className="h-5 w-5" /> },
    { id: "profile", label: "Profile", icon: <User className="h-5 w-5" /> },
    {
      id: "sign-out",
      label: "Sign Out",
      icon: <LogOut className="h-5 w-5" />,
      onClick: () => navigate("/login"),
    },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "book", label: "New Booking", icon: <Plus className="h-3.5 w-3.5" />, primary: true },
    { id: "track", label: "Track Parcel", icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: "label", label: "Box Label", icon: <Printer className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Customer Portal"
      pageTitle="Customer Home Dashboard"
      pageSubtitle="Signed in — ready for Section 04 Dashboard, Booking & Live Tracking"
      navItems={navItems}
      quickActions={quickActions}
      userName="Zuha Maryam"
      userRole="B2B Business Customer"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Active Shipments" value={4} helper="Moratuwa → Jaffna corridor" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="In Transit" value={2} helper="Live GPS bus active" icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Delivered" value={28} helper="OTP confirmed handovers" icon={<User className="h-5 w-5" />} />
      </div>

      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <LiveBusMarker direction="East" label="BBX-2026-8412 · Bus NP-GA-2104" />
        <p className="mt-3 text-sm text-[#6B7280]">
          You signed in successfully! Click <strong>Sign Out</strong> in the left sidebar to test the Login screens again.
        </p>
      </div>
    </PortalLayout>
  );
}

/**
 * Simple placeholder for upcoming screens (Sign-Up & Live Tracking) until we build their Figma sections.
 */
function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAFB] p-6 text-center">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#111827]">{title}</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          We will build this screen in the next Figma section!
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#DC2626] px-5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Back to Customer Login
        </Link>
      </div>
    </div>
  );
}

/**
 * Root Customer Portal application connecting all routes and the shared Customer Care dialog.
 */
export function App() {
  const [careOpen, setCareOpen] = useState(false);

  return (
    <BrowserRouter>
      <Routes>
        {/* Default route opens Screen 01 — Customer Login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/login"
          element={<CustomerLoginPage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route
          path="/login/individual"
          element={<IndividualLoginPage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route
          path="/login/corporate"
          element={<CorporateLoginPage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage onCustomerCareClick={() => setCareOpen(true)} />}
        />

        {/* Signed-in dashboard & upcoming screens */}
        <Route
          path="/dashboard"
          element={<CustomerDashboardPlaceholder onCustomerCareClick={() => setCareOpen(true)} />}
        />
               <Route
          path="/signup"
          element={<SignUpAccountTypePage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route
          path="/signup/individual"
          element={<IndividualSignUpPage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route
          path="/signup/corporate"
          element={<CorporateSignUpPage onCustomerCareClick={() => setCareOpen(true)} />}
        />
        <Route path="/live-tracking" element={<ComingSoonPage title="Live Parcel Tracking" />} />
      </Routes>

      {/* Simple Customer Care popup when the floating bottom-right button is clicked */}
      {careOpen ? (
        <div className="fixed right-6 bottom-20 z-50 w-80 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">BusBox Customer Care</h3>
              <p className="text-xs text-emerald-600">Online · Avg reply under 2 mins</p>
            </div>
            <button
              type="button"
              onClick={() => setCareOpen(false)}
              aria-label="Close Customer Care"
              className="rounded-lg p-1 text-[#6B7280] hover:bg-gray-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 space-y-3 text-xs text-[#6B7280]">
            <p className="rounded-xl bg-[#FEF2F2] p-3 text-[#111827]">
              Hi! Need help signing in or tracking a parcel? Call our 24/7 hotline or chat below.
            </p>
            <div className="flex items-center gap-2 font-semibold text-[#DC2626]">
              <Phone className="h-4 w-4" />
              <span>+94 11 234 5678 (Colombo Support)</span>
            </div>
          </div>
        </div>
      ) : null}
    </BrowserRouter>
  );
}