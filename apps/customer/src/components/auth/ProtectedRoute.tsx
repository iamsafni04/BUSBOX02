// Blocks private Customer Portal pages until a customer is signed in.
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Redirects to /login if no customer session is active.
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { customer, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] text-sm font-medium text-[#6B7280]">
        Loading your BusBox portal...
      </div>
    );
  }

  if (!customer) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
