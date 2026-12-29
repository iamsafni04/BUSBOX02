// Main router that connects all Customer Portal pages and URLs.
import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Phone, X } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { CustomerLoginPage } from "./pages/auth/CustomerLoginPage";
import { IndividualLoginPage } from "./pages/auth/IndividualLoginPage";
import { CorporateLoginPage } from "./pages/auth/CorporateLoginPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { SignUpAccountTypePage } from "./pages/auth/SignUpAccountTypePage";
import { IndividualSignUpPage } from "./pages/auth/IndividualSignUpPage";
import { CorporateSignUpPage } from "./pages/auth/CorporateSignUpPage";
import { DashboardPage } from "./pages/DashboardPage";
import { MyParcelsPage } from "./pages/MyParcelsPage";
import { CustomerProfilePage } from "./pages/CustomerProfilePage";
import { NewBookingPage } from "./pages/NewBookingPage";
import { BookingConfirmationPage } from "./pages/BookingConfirmationPage";
import { LiveTrackingPage } from "./pages/LiveTrackingPage";
import { ReceiverPassPage } from "./pages/ReceiverPassPage";
import { HistoryPage } from "./pages/HistoryPage";
import { SavedStopsPage } from "./pages/SavedStopsPage";
import { ComplaintsPage } from "./pages/ComplaintsPage";
import { NotificationsPage } from "./pages/NotificationsPage";

// Sets up all page routes and the Customer Care popup.
export function App() {
  // Controls if the Customer Care popup is open.
  const [careOpen, setCareOpen] = useState(false);
  const openCare = () => setCareOpen(true);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Login and Sign-Up pages */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<CustomerLoginPage onCustomerCareClick={openCare} />} />
          <Route path="/login/individual" element={<IndividualLoginPage onCustomerCareClick={openCare} />} />
          <Route path="/login/corporate" element={<CorporateLoginPage onCustomerCareClick={openCare} />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage onCustomerCareClick={openCare} />} />
          <Route path="/signup" element={<SignUpAccountTypePage onCustomerCareClick={openCare} />} />
          <Route path="/signup/individual" element={<IndividualSignUpPage onCustomerCareClick={openCare} />} />
          <Route path="/signup/corporate" element={<CorporateSignUpPage onCustomerCareClick={openCare} />} />

          {/* Public Receiver Quick Track & Collection QR Pass pages */}
          <Route path="/live-tracking" element={<LiveTrackingPage onCustomerCareClick={openCare} />} />
          <Route path="/receiver-pass" element={<ReceiverPassPage onCustomerCareClick={openCare} />} />

          {/* Main Customer Portal pages (require sign-in) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/new-booking"
            element={
              <ProtectedRoute>
                <NewBookingPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/booking-confirmation"
            element={
              <ProtectedRoute>
                <BookingConfirmationPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute>
                <MyParcelsPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved-stops"
            element={
              <ProtectedRoute>
                <SavedStopsPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <HistoryPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/complaints"
            element={
              <ProtectedRoute>
                <ComplaintsPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <CustomerProfilePage onCustomerCareClick={openCare} />
              </ProtectedRoute>
            }
          />
        </Routes>

        {/* Customer Care popup box */}
        {careOpen && (
          <div className="fixed right-6 bottom-20 z-50 w-80 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">BusBox Customer Care</h3>
                <p className="text-xs text-emerald-600">Online · Avg reply under 2 mins</p>
              </div>
              <button
                type="button"
                onClick={() => setCareOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#6B7280] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-3 text-xs text-[#6B7280]">
              <p className="rounded-xl bg-[#FEF2F2] p-3 text-[#111827]">
                Hi! Need help signing in or tracking a parcel? Call our 24/7 hotline below.
              </p>
              <div className="flex items-center gap-2 font-semibold text-[#DC2626]">
                <Phone className="h-4 w-4" />
                <span>+94 123456789</span>
              </div>
            </div>
          </div>
        )}
      </BrowserRouter>
    </AuthProvider>
  );
}