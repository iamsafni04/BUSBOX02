// Shares the signed-in customer session and login/signup/logout helpers across the whole app.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  getCurrentCustomer,
  loginCorporate,
  loginIndividual,
  logoutCustomer,
  registerCorporate,
  registerIndividual,
  updateCustomerProfile,
  type CorporateSignUpPayload,
  type CustomerAccount,
  type IndividualSignUpPayload,
  type UpdateProfilePayload,
} from "../services/authService";

type AuthContextValue = {
  customer: CustomerAccount | null;
  loading: boolean;
  signInIndividual: (phone: string, password: string) => Promise<CustomerAccount>;
  signInCorporate: (identifier: string, password: string) => Promise<CustomerAccount>;
  signUpIndividual: (payload: IndividualSignUpPayload) => Promise<CustomerAccount>;
  signUpCorporate: (payload: CorporateSignUpPayload) => Promise<CustomerAccount>;
  updateProfile: (updates: UpdateProfilePayload) => Promise<CustomerAccount>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Wraps the app so every page can read the logged-in customer without prop drilling.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the signed-in customer session on initial page load.
  useEffect(() => {
    let active = true;
    getCurrentCustomer()
      .then((user) => {
        if (active) setCustomer(user);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function signInIndividual(phone: string, password: string) {
    const user = await loginIndividual(phone, password);
    setCustomer(user);
    return user;
  }

  async function signInCorporate(identifier: string, password: string) {
    const user = await loginCorporate(identifier, password);
    setCustomer(user);
    return user;
  }

  async function signUpIndividual(payload: IndividualSignUpPayload) {
    const user = await registerIndividual(payload);
    setCustomer(user);
    return user;
  }

  async function signUpCorporate(payload: CorporateSignUpPayload) {
    const user = await registerCorporate(payload);
    setCustomer(user);
    return user;
  }

  async function updateProfile(updates: UpdateProfilePayload) {
    if (!customer) {
      throw new Error("Please sign in to update your profile.");
    }
    const updated = await updateCustomerProfile(customer.id, updates);
    setCustomer(updated);
    return updated;
  }

  async function signOut() {
    await logoutCustomer();
    setCustomer(null);
  }

  return (
    <AuthContext.Provider
      value={{
        customer,
        loading,
        signInIndividual,
        signInCorporate,
        signUpIndividual,
        signUpCorporate,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook for any component to access the current customer and auth actions.
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
