// Routes the Conductor Portal between demo sign-in and the dashboard.
import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AlertTriangle, CheckCircle2, LayoutDashboard, Package, QrCode, Settings, Wallet } from "lucide-react";
import { Button, KpiCard, PortalLayout, type SidebarNavItem, type TopbarQuickAction } from "@busbox/ui";
import { SignInPage } from "./pages/SignInPage";
import { clearDemoSession, hasDemoSession, startDemoSession } from "./services/demoAuth";

/** Routes to the dashboard only during an active development preview. */
export function App() {
  // Read the stored demo session once so refreshing a signed-in tab keeps it open.
  const [signedIn, setSignedIn] = useState(hasDemoSession);

  /** Keeps the current tab signed in and optionally remembers it across browser restarts. */
  function handleSignIn(remember: boolean) {
    if (startDemoSession(remember)) setSignedIn(true);
  }

  /** Clears the demo session and returns the user to the sign-in screen. */
  function handleSignOut() {
    clearDemoSession();
    setSignedIn(false);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/sign-in"
          element={signedIn ? <Navigate replace to="/dashboard" /> : <SignInPage onSignIn={handleSignIn} />}
        />
        <Route
          path="/dashboard"
          element={signedIn ? <Dashboard onSignOut={handleSignOut} /> : <Navigate replace to="/sign-in" />}
        />
        <Route path="*" element={<Navigate replace to={signedIn ? "/dashboard" : "/sign-in"} />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Shows the existing dashboard after the conductor signs in. */
function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const navItems: SidebarNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-5 w-5" />, active: true },
    { id: "receive", label: "Receive Parcels", icon: <QrCode className="h-5 w-5" /> },
    { id: "dispatch", label: "Dispatch & OTP", icon: <CheckCircle2 className="h-5 w-5" /> },
    { id: "onboard", label: "Onboard", icon: <Package className="h-5 w-5" /> },
    { id: "revenue", label: "Revenue", icon: <Wallet className="h-5 w-5" /> },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const quickActions: TopbarQuickAction[] = [
    { id: "scan-qr", label: "Scan QR", icon: <QrCode className="h-3.5 w-3.5" />, primary: true },
    { id: "otp", label: "Verify OTP", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
    { id: "breakdown", label: "Breakdown", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  ];

  return (
    <PortalLayout
      portalName="Conductor Portal"
      pageTitle="Conductor Dashboard"
      pageSubtitle="Starter shell ready for Hamsa's Conductor Portal screens"
      navItems={navItems}
      quickActions={quickActions}
      userName="Hamsa"
      userRole="Bus WP-ND-4521 · Colombo → Batticaloa"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Onboard Parcels" value={24} helper="Verified QR custody" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Delivered Today" value={14} helper="OTP & Bill QR verified" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiCard label="Trip Revenue" value="LKR 18,400" helper="Commission + COD summary" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <Button type="button" variant="outline" className="mt-6" onClick={onSignOut}>
        Sign out
      </Button>
    </PortalLayout>
  );
}
