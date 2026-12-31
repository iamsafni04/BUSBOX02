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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Normalize a Sri Lankan phone number into 11 digits starting with 94 (e.g. "94771234567"), or null if invalid.
export function normalizeSriLankaPhoneDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (/^940[1-9]\d{8}$/.test(digits)) return `94${digits.slice(3)}`;
  if (/^94[1-9]\d{8}$/.test(digits)) return digits;
  if (/^0[1-9]\d{8}$/.test(digits)) return `94${digits.slice(1)}`;
  if (/^[1-9]\d{8}$/.test(digits)) return `94${digits}`;
  return null;
}

// Convert a Sri Lankan phone number into an internal email for Supabase Auth.
function phoneToAuthEmail(phone: string): string {
  const normalized = normalizeSriLankaPhoneDigits(phone);
  if (normalized) {
    return `${normalized}@phone.busbox.lk`;
  }
  const digits = phone.replace(/\D/g, "");
  const clean = digits.startsWith("940")
    ? `94${digits.slice(3)}`
    : digits.startsWith("94")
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

  const account = await fetchFullCustomerAccount(data.user);
  // Block Corporate accounts from signing in through Individual login.
  if (account.accountType !== "INDIVIDUAL") {
    await supabase.auth.signOut();
    throw new Error(
      "This account is registered as a Corporate business account. Please sign in through Corporate business login."
    );
  }

  return account;
}

// Format 11 normalized Sri Lankan digits ("94771234567") as "+94 77 123 4567".
export function formatSriLankaPhone(normalizedDigits: string): string {
  const local = normalizedDigits.slice(2);
  return `+94 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`.trim();
}

// Result returned after a password reset request so the UI knows whether Email or SMS was used.
export type PasswordResetResult = {
  channel: "email" | "sms";
  destination: string;
};

// Look up a customer's real email from Supabase RPC using all common Sri Lankan phone formats.
async function lookupEmailByPhoneRpc(phoneInput: string): Promise<string | null> {
  const clean = phoneInput.trim();
  const normalized = normalizeSriLankaPhoneDigits(clean);
  const candidates: string[] = [clean];

  if (normalized) {
    const local9 = normalized.slice(2);
    const extra = [
      local9,
      `0${local9}`,
      `+94 ${local9}`,
      `+94${local9}`,
      formatSriLankaPhone(normalized),
      normalized,
    ];
    for (const item of extra) {
      if (!candidates.includes(item)) candidates.push(item);
    }
  }

  for (const candidate of candidates) {
    const { data: resolvedEmail } = await supabase.rpc("resolve_corporate_login_email", {
      p_phone: candidate,
    });
    // Only accept real email addresses (ignore placeholders like "Not provided" or synthetic @phone.busbox.lk).
    if (
      typeof resolvedEmail === "string" &&
      EMAIL_REGEX.test(resolvedEmail.trim()) &&
      !resolvedEmail.trim().toLowerCase().endsWith("@phone.busbox.lk")
    ) {
      return resolvedEmail.trim().toLowerCase();
    }
  }

  return null;
}

// Look up a Corporate user's real login email when they type a phone number instead of an email.
async function resolveCorporateAuthEmail(identifier: string): Promise<string> {
  const clean = identifier.trim();
  if (clean.includes("@")) return clean.toLowerCase();

  const resolvedEmail = await lookupEmailByPhoneRpc(clean);
  if (resolvedEmail) return resolvedEmail;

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

  const account = await fetchFullCustomerAccount(data.user);
  // Block Individual accounts from signing in through Corporate business login.
  if (account.accountType !== "CORPORATE") {
    await supabase.auth.signOut();
    throw new Error(
      "This account is registered as an Individual account. Please sign in through Individual login."
    );
  }

  return account;
}

// Send a password reset request via Supabase Auth (for real emails) or SMS recovery (for phone-only accounts).
export async function requestPasswordReset(
  contact: string,
  mode?: "phone" | "email"
): Promise<PasswordResetResult> {
  const clean = contact.trim();
  if (!clean) {
    throw new Error(
      mode === "phone"
        ? "Please enter your phone number."
        : mode === "email"
          ? "Please enter your business email."
          : "Please enter your phone number or business email."
    );
  }

  const isEmail = mode === "email" || (!mode && clean.includes("@"));
  if (isEmail) {
    if (!EMAIL_REGEX.test(clean) || clean.toLowerCase().endsWith("@phone.busbox.lk")) {
      throw new Error("Please enter a valid business email address.");
    }
    const targetEmail = clean.toLowerCase();
    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);
    if (error) throw new Error(error.message);
    return { channel: "email", destination: targetEmail };
  }

  // Validate Sri Lankan phone number (9 digits after +94, or 10 digits starting with 0).
  const normalizedDigits = normalizeSriLankaPhoneDigits(clean);
  if (!normalizedDigits) {
    throw new Error(
      "Please enter a valid Sri Lankan phone number (9 digits after +94, e.g. 77 123 4567, or 10 digits starting with 0)."
    );
  }

  // If this phone number is linked to a real email (e.g. Corporate account), send a Supabase reset email.
  const realEmail = await lookupEmailByPhoneRpc(clean);
  if (realEmail) {
    const { error } = await supabase.auth.resetPasswordForEmail(realEmail);
    if (error) throw new Error(error.message);
    return { channel: "email", destination: realEmail };
  }

  // Individual phone-only accounts use internal @phone.busbox.lk aliases (which cannot receive SMTP email).
  // Return an SMS recovery confirmation instead of calling resetPasswordForEmail on a non-routable domain.
  return {
    channel: "sms",
    destination: formatSriLankaPhone(normalizedDigits),
  };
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