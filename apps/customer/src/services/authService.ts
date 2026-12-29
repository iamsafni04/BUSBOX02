// Authentication and customer profile service connected to Supabase Auth, public.profiles, and public.customer_profiles.
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export type CustomerVerificationStatus = "UNVERIFIED" | "VERIFIED" | "REJECTED";

// Logged-in customer profile returned to the UI.
export type CustomerAccount = {
  id: string;
  accountType: "INDIVIDUAL" | "CORPORATE";
  verificationStatus: CustomerVerificationStatus;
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
  nicFrontFile?: File | null;
  nicBackFile?: File | null;
  selfieFile?: File | null;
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
  docFrontFile?: File | null;
  docBackFile?: File | null;
  selfieFile?: File | null;
  password: string;
};

export type UpdateProfilePayload = {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  nearestHub: string;
};

type CustomerProfileRow = {
  id: string;
  account_type: "INDIVIDUAL" | "CORPORATE";
  company_name: string;
  email: string;
  phone: string;
  address: string;
  nearest_hub: string;
  nic_number: string | null;
  br_number: string | null;
  created_at: string;
};

// Build 2-letter initials from a person's full name (e.g. "Zuha Maryam" -> "ZM").
function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Convert a Sri Lankan phone number into an internal email for Supabase Auth.
function phoneToAuthEmail(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const clean = digits.startsWith("94")
    ? digits
    : digits.startsWith("0")
      ? `94${digits.slice(1)}`
      : `94${digits}`;
  return `${clean}@phone.busbox.lk`;
}

// Combine Auth user + public.profiles + public.customer_profiles into the CustomerAccount object.
function buildCustomerAccount(
  user: User,
  displayName?: string,
  details?: CustomerProfileRow | null,
  verificationStatus?: string | null
): CustomerAccount {
  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const accountType =
    details?.account_type ??
    (meta.accountType === "CORPORATE" ? "CORPORATE" : "INDIVIDUAL");
  const fullName = displayName || meta.fullName || user.email || "Customer";
  const isSyntheticEmail = (user.email ?? "").endsWith("@phone.busbox.lk");
  const normalizedVerification: CustomerVerificationStatus =
    verificationStatus === "VERIFIED"
      ? "VERIFIED"
      : verificationStatus === "REJECTED"
        ? "REJECTED"
        : "UNVERIFIED";

  return {
    id: user.id,
    accountType,
    verificationStatus: normalizedVerification,
    initials: makeInitials(fullName),
    fullName,
    roleLabel: accountType === "CORPORATE" ? "B2B Customer" : "Individual Customer",
    companyName:
      details?.company_name ||
      meta.companyName ||
      (accountType === "CORPORATE" ? "Corporate Account" : "Personal Account"),
    email:
      details?.email ||
      meta.contactEmail ||
      (isSyntheticEmail ? "Not provided" : (user.email ?? "Not provided")),
    phone: details?.phone || meta.phone || "Not provided",
    address: details?.address || meta.address || "Not provided",
    nearestHub: details?.nearest_hub || meta.nearestHub || "Colombo Central",
    nicNumber: details?.nic_number ?? meta.nicNumber,
    brNumber: details?.br_number ?? meta.brNumber,
    createdAt: details?.created_at ?? user.created_at,
  };
}

// Fetch the customer's public.profiles (including Admin verification_status) and public.customer_profiles rows.
async function fetchFullCustomerAccount(user: User): Promise<CustomerAccount> {
  const [profileRes, detailsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, verification_status")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("customer_profiles").select("*").eq("id", user.id).maybeSingle(),
  ]);

  let displayName = profileRes.data?.display_name ?? undefined;
  let verificationStatus: string | null | undefined =
    (profileRes.data as { verification_status?: string } | null)?.verification_status;

  // Fallback safely if the Admin verification_status migration has not been executed yet.
  if (profileRes.error) {
    const fallback = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();
    displayName = fallback.data?.display_name ?? undefined;
    verificationStatus = "UNVERIFIED";
  }

  return buildCustomerAccount(
    user,
    displayName,
    (detailsRes.data as CustomerProfileRow | null) ?? null,
    verificationStatus
  );
}

// Get the currently signed-in customer session (or null if signed out).
export async function getCurrentCustomer(): Promise<CustomerAccount | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return fetchFullCustomerAccount(data.user);
}

// Upload one KYC file (NIC, selfie, or BR doc) into the private kyc-documents bucket.
async function uploadKycFile(
  userId: string,
  slot: string,
  file?: File | null
): Promise<string | null> {
  if (!file) return null;

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `${userId}/${slot}.${ext}`;

  const { error } = await supabase.storage
    .from("kyc-documents")
    .upload(filePath, file, { upsert: true });

  if (error) throw new Error(`Could not upload ${slot}: ${error.message}`);
  return filePath;
}

// Register a new Individual customer in Supabase Auth, public.profiles, and public.customer_profiles.
export async function registerIndividual(
  payload: IndividualSignUpPayload
): Promise<CustomerAccount> {
  const fullName = `${payload.firstName} ${payload.lastName}`.trim();
  const formattedPhone = payload.phone.startsWith("+94")
    ? payload.phone.trim()
    : `+94 ${payload.phone.trim()}`;
  const formattedAddress =
    [payload.address, payload.town, payload.district, payload.province, payload.postalCode]
      .filter((part) => part.trim().length > 0)
      .join(", ") || "Not provided";
  const nearestHub = payload.district.trim()
    ? `${payload.district.trim()} Hub`
    : "Colombo Central";
  const authEmail = phoneToAuthEmail(payload.phone);

  const { data, error } = await supabase.auth.signUp({
    email: authEmail,
    password: payload.password,
    options: {
      data: { accountType: "INDIVIDUAL", fullName },
    },
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Sign-up failed. Please try again.");

  // 1. Insert shared role row in public.profiles.
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: data.user.id,
    display_name: fullName,
    role: "CUSTOMER",
    active: true,
  });
  if (profileError) throw new Error(profileError.message);

  // 2. Upload live-captured NIC and selfie photos into private Supabase Storage.
  const [nicFrontPath, nicBackPath, selfiePath] = await Promise.all([
    uploadKycFile(data.user.id, "nic-front", payload.nicFrontFile),
    uploadKycFile(data.user.id, "nic-back", payload.nicBackFile),
    uploadKycFile(data.user.id, "selfie", payload.selfieFile),
  ]);

  // 3. Insert Individual customer details + photo paths in public.customer_profiles.
  const { data: detailsRow, error: detailsError } = await supabase
    .from("customer_profiles")
    .upsert({
      id: data.user.id,
      account_type: "INDIVIDUAL",
      company_name: "Personal Account",
      email: "Not provided",
      phone: formattedPhone,
      address: formattedAddress,
      nearest_hub: nearestHub,
      nic_number: payload.nicNumber.trim(),
      br_number: null,
      nic_front_path: nicFrontPath,
      nic_back_path: nicBackPath,
      selfie_path: selfiePath,
    })
    .select()
    .single();

  if (detailsError) throw new Error(detailsError.message);
  return buildCustomerAccount(data.user, fullName, detailsRow as CustomerProfileRow);
}

// Register a new Corporate customer in Supabase Auth, public.profiles, and public.customer_profiles.
export async function registerCorporate(
  payload: CorporateSignUpPayload
): Promise<CustomerAccount> {
  const fullName =
    `${payload.fullName} ${payload.lastName}`.trim() || payload.companyName.trim();
  const cleanEmail = payload.businessEmail.trim().toLowerCase();
  const formattedAddress =
    [payload.address, payload.district, payload.province, payload.postalCode]
      .filter((part) => part.trim().length > 0)
      .join(", ") || "Not provided";
  const nearestHub = payload.district.trim()
    ? `${payload.district.trim()} Hub`
    : "Colombo Central";

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: payload.password,
    options: {
      data: { accountType: "CORPORATE", fullName },
    },
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Corporate sign-up failed. Please try again.");

  // 1. Insert shared role row in public.profiles.
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: data.user.id,
    display_name: fullName,
    role: "CUSTOMER",
    active: true,
  });
  if (profileError) throw new Error(profileError.message);

  // 2. Upload BR documents and live selfie into private Supabase Storage.
  const [brFrontPath, brBackPath, selfiePath] = await Promise.all([
    uploadKycFile(data.user.id, "br-front", payload.docFrontFile),
    uploadKycFile(data.user.id, "br-back", payload.docBackFile),
    uploadKycFile(data.user.id, "selfie", payload.selfieFile),
  ]);

  // 3. Insert Corporate customer details + document paths in public.customer_profiles.
  const { data: detailsRow, error: detailsError } = await supabase
    .from("customer_profiles")
    .upsert({
      id: data.user.id,
      account_type: "CORPORATE",
      company_name: payload.companyName.trim(),
      email: cleanEmail,
      phone: "Not provided",
      address: formattedAddress,
      nearest_hub: nearestHub,
      nic_number: null,
      br_number: payload.registrationNumber.trim(),
      br_front_path: brFrontPath,
      br_back_path: brBackPath,
      selfie_path: selfiePath,
    })
    .select()
    .single();

  if (detailsError) throw new Error(detailsError.message);
  return buildCustomerAccount(data.user, fullName, detailsRow as CustomerProfileRow);
}

// Sign in an Individual customer with phone number (or email) and password.
export async function loginIndividual(
  phoneOrEmail: string,
  password: string
): Promise<CustomerAccount> {
  const clean = phoneOrEmail.trim();
  const authEmail = clean.includes("@") ? clean.toLowerCase() : phoneToAuthEmail(clean);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Invalid phone number/email or password.");
  }

  return fetchFullCustomerAccount(data.user);
}

// Look up a Corporate user's real login email when they type a phone number instead of an email.
async function resolveCorporateAuthEmail(identifier: string): Promise<string> {
  const clean = identifier.trim();
  if (clean.includes("@")) return clean.toLowerCase();

  const { data: resolvedEmail } = await supabase.rpc("resolve_corporate_login_email", {
    p_phone: clean,
  });

  if (typeof resolvedEmail === "string" && resolvedEmail.length > 0) {
    return resolvedEmail;
  }

  return phoneToAuthEmail(clean);
}

// Sign in a Corporate customer with business email (or phone number) and password.
export async function loginCorporate(
  identifier: string,
  password: string
): Promise<CustomerAccount> {
  const authEmail = await resolveCorporateAuthEmail(identifier);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Invalid email/phone or password.");
  }

  return fetchFullCustomerAccount(data.user);
}

// Send a password reset email via Supabase Auth.
export async function requestPasswordReset(contact: string): Promise<void> {
  const clean = contact.trim();
  if (!clean) {
    throw new Error("Please enter your phone number or business email.");
  }

  const targetEmail = await resolveCorporateAuthEmail(clean);
  const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);
  if (error) throw new Error(error.message);
}

// Sign out the current customer session in Supabase Auth.
export async function logoutCustomer(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// Update the signed-in customer's details in both public.profiles and public.customer_profiles.
export async function updateCustomerProfile(
  customerId: string,
  updates: UpdateProfilePayload
): Promise<CustomerAccount> {
  const cleanName = updates.fullName.trim();

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: cleanName })
    .eq("id", customerId);

  if (profileError) throw new Error(profileError.message);

  const { data: detailsRow, error: detailsError } = await supabase
    .from("customer_profiles")
    .update({
      company_name: updates.companyName.trim() || "Personal Account",
      email: updates.email.trim() || "Not provided",
      phone: updates.phone.trim() || "Not provided",
      address: updates.address.trim() || "Not provided",
      nearest_hub: updates.nearestHub.trim() || "Colombo Central",
    })
    .eq("id", customerId)
    .select()
    .single();

  if (detailsError) throw new Error(detailsError.message);

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    throw new Error(authError?.message || "Session expired. Please sign in again.");
  }

  return fetchFullCustomerAccount(authData.user);
}