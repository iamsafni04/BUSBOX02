// Local demo account only. No credentials or recovery requests go to a server.
export const email = "atheef@busbox.lk";
let password = import.meta.env.VITE_BUS_TEST_PASSWORD ?? "";
let code = "";
let verified = false;

// Save only a demo session flag when the login matches.
export function login(address: string, input: string, remember: boolean) {
  if (!password || address !== email || input !== password) return false;
  (remember ? localStorage : sessionStorage).setItem("bus-demo", "yes");
  return true;
}

// Clear both possible session locations on sign out.
export function logout() {
  localStorage.removeItem("bus-demo");
  sessionStorage.removeItem("bus-demo");
}

// Show the simulated email code locally for testing.
export function requestCode() {
  verified = false;
  code = String(Math.floor(100000 + Math.random() * 900000));
  return code;
}

// A recovery code can be used once.
export function verify(input: string) {
  verified = !!code && input === code;
  if (verified) code = "";
  return verified;
}

// Keep the changed demo password in memory for this page session.
export function reset(input: string) {
  if (!verified) return false;
  verified = false;
  password = input;
  logout();
  return true;
}
