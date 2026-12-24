// Async authentication and customer account service.
// Replace the inside of these functions with Supabase Auth once the team database tables are ready.
import { readStore, removeStore, writeStore } from "./storageHelper";

// Logged-in customer profile returned to the UI.
export type CustomerAccount = {
  id: string;
  accountType: "INDIVIDUAL" | "CORPORATE";
  initials: string;
  fullName: string;
  roleLabel: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  nearestHub: string;
  nicNumber?: string;
  brNumber?: string;
  createdAt: string;
};

// Internal account record including password for local sign-in checks before Supabase Auth is wired.
type StoredAccount = CustomerAccount & {
  password: string;
};

export type IndividualSignUpPayload = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  town: string;
  postalCode: string;
  district: string;
  province: string;
  nicNumber: string;
  password: string;
};

export type CorporateSignUpPayload = {
  fullName: string;
  lastName: string;
  companyName: string;
  businessEmail: string;
  address: string;
  postalCode: string;
  district: string;
  province: string;
  registrationNumber: string;
  password: string;
};

const ACCOUNTS_KEY = "busbox_customer_accounts";
const SESSION_KEY = "busbox_customer_session_id";

// Build 2-letter initials from a person's full name (e.g. "Zuha Maryam" -> "ZM").
function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Strip passwords before returning a customer object to React components.
function toPublicAccount(record: StoredAccount): CustomerAccount {
  const { password: _password, ...publicData } = record;
  return publicData;
}

// Normalize phone strings so "+94 77 123 4567" and "771234567" match cleanly.
function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^\+94/, "").replace(/^0/, "");
}

// Get the currently signed-in customer session (or null if signed out).
export async function getCurrentCustomer(): Promise<CustomerAccount | null> {
  const sessionId = readStore<string | null>(SESSION_KEY, null);
  if (!sessionId) return null;

  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const found = accounts.find((acc) => acc.id === sessionId);
  return found ? toPublicAccount(found) : null;
}

// Register a new Individual customer account and start a signed-in session.
export async function registerIndividual(
  payload: IndividualSignUpPayload
): Promise<CustomerAccount> {
  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const normalizedPhone = normalizePhone(payload.phone);

  const duplicate = accounts.find(
    (acc) => acc.phone && normalizePhone(acc.phone) === normalizedPhone
  );
  if (duplicate) {
    throw new Error("An account with this phone number already exists.");
  }

  const fullName = `${payload.firstName} ${payload.lastName}`.trim();
  const formattedAddress = [
    payload.address,
    payload.town,
    payload.district,
    payload.province,
    payload.postalCode,
  ]
    .filter((part) => part.trim().length > 0)
    .join(", ");

  const newAccount: StoredAccount = {
    id: `cust_${Date.now()}`,
    accountType: "INDIVIDUAL",
    initials: makeInitials(fullName),
    fullName,
    roleLabel: "Individual Customer",
    companyName: "Personal Account",
    email: "Not provided",
    phone: payload.phone.startsWith("+94") ? payload.phone : `+94 ${payload.phone.trim()}`,
    address: formattedAddress || "Not provided",
    nearestHub: payload.district.trim() ? `${payload.district.trim()} Hub` : "Colombo Central",
    nicNumber: payload.nicNumber.trim(),
    password: payload.password,
    createdAt: new Date().toISOString(),
  };

  writeStore(ACCOUNTS_KEY, [newAccount, ...accounts]);
  writeStore(SESSION_KEY, newAccount.id);
  return toPublicAccount(newAccount);
}

// Register a new Corporate customer account and start a signed-in session.
export async function registerCorporate(
  payload: CorporateSignUpPayload
): Promise<CustomerAccount> {
  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const cleanEmail = payload.businessEmail.trim().toLowerCase();

  const duplicate = accounts.find(
    (acc) => acc.email.toLowerCase() === cleanEmail
  );
  if (duplicate) {
    throw new Error("An account with this business email already exists.");
  }

  const fullName = `${payload.fullName} ${payload.lastName}`.trim();
  const formattedAddress = [
    payload.address,
    payload.district,
    payload.province,
    payload.postalCode,
  ]
    .filter((part) => part.trim().length > 0)
    .join(", ");

  const newAccount: StoredAccount = {
    id: `corp_${Date.now()}`,
    accountType: "CORPORATE",
    initials: makeInitials(fullName || payload.companyName),
    fullName: fullName || payload.companyName.trim(),
    roleLabel: "B2B Customer",
    companyName: payload.companyName.trim(),
    email: cleanEmail,
    phone: "Not provided",
    address: formattedAddress || "Not provided",
    nearestHub: payload.district.trim() ? `${payload.district.trim()} Hub` : "Colombo Central",
    brNumber: payload.registrationNumber.trim(),
    password: payload.password,
    createdAt: new Date().toISOString(),
  };

  writeStore(ACCOUNTS_KEY, [newAccount, ...accounts]);
  writeStore(SESSION_KEY, newAccount.id);
  return toPublicAccount(newAccount);
}

// Sign in an Individual customer with phone number and password.
export async function loginIndividual(
  phone: string,
  password: string
): Promise<CustomerAccount> {
  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const target = normalizePhone(phone);

  const match = accounts.find(
    (acc) => acc.phone && normalizePhone(acc.phone) === target
  );
  if (!match) {
    throw new Error("No account found for this phone number. Please sign up first.");
  }
  if (match.password !== password) {
    throw new Error("Incorrect password. Please try again.");
  }

  writeStore(SESSION_KEY, match.id);
  return toPublicAccount(match);
}

// Sign in a Corporate customer with business email or phone number and password.
export async function loginCorporate(
  identifier: string,
  password: string
): Promise<CustomerAccount> {
  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const cleanId = identifier.trim().toLowerCase();
  const normalizedPhone = normalizePhone(identifier);

  const match = accounts.find(
    (acc) =>
      acc.email.toLowerCase() === cleanId ||
      (acc.phone && normalizePhone(acc.phone) === normalizedPhone)
  );
  if (!match) {
    throw new Error("No corporate account found for those details. Please sign up first.");
  }
  if (match.password !== password) {
    throw new Error("Incorrect password. Please try again.");
  }

  writeStore(SESSION_KEY, match.id);
  return toPublicAccount(match);
}

// Send a password reset request for an email or phone number.
export async function requestPasswordReset(contact: string): Promise<void> {
  if (!contact.trim()) {
    throw new Error("Please enter your phone number or business email.");
  }
}

// Sign out the current customer session.
export async function logoutCustomer(): Promise<void> {
  removeStore(SESSION_KEY);
}

export type UpdateProfilePayload = {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  nearestHub: string;
};

// Update the signed-in customer's profile details and return the updated account.
export async function updateCustomerProfile(
  customerId: string,
  updates: UpdateProfilePayload
): Promise<CustomerAccount> {
  const accounts = readStore<StoredAccount[]>(ACCOUNTS_KEY, []);
  const index = accounts.findIndex((acc) => acc.id === customerId);
  if (index === -1) {
    throw new Error("Customer account not found.");
  }

  const cleanName = updates.fullName.trim() || accounts[index].fullName;
  const updated: StoredAccount = {
    ...accounts[index],
    fullName: cleanName,
    initials: makeInitials(cleanName),
    companyName: updates.companyName.trim() || accounts[index].companyName,
    email: updates.email.trim() || "Not provided",
    phone: updates.phone.trim() || "Not provided",
    address: updates.address.trim() || "Not provided",
    nearestHub: updates.nearestHub.trim() || accounts[index].nearestHub,
  };

  const nextAccounts = [...accounts];
  nextAccounts[index] = updated;
  writeStore(ACCOUNTS_KEY, nextAccounts);
  return toPublicAccount(updated);
}
