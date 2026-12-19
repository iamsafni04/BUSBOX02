// Stores the local preview session for the Vite development server.
const SESSION_KEY = "busbox.conductor.demoSession";

// Vite replaces this built-in boolean with false in production builds.
export const isDemoAuthEnabled = import.meta.env.DEV;

/** Generates a recovery code for the development preview without contacting a server. */
export function createDemoRecoveryCode() {
  if (!isDemoAuthEnabled) return null;
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
}

/** Restores a demo session from this tab or a previous remembered sign-in. */
export function hasDemoSession() {
  if (!isDemoAuthEnabled) return false;

  try {
    return window.localStorage.getItem(SESSION_KEY) === "active"
      || window.sessionStorage.getItem(SESSION_KEY) === "active";
  } catch {
    return false;
  }
}

/** Starts a preview session and saves a flag in the chosen storage area. */
export function startDemoSession(remember: boolean) {
  if (!isDemoAuthEnabled) return false;

  clearDemoSession();

  try {
    const storage = remember ? window.localStorage : window.sessionStorage;
    storage.setItem(SESSION_KEY, "active");
  } catch {
    // The current tab can still sign in when browser storage is unavailable.
  }

  return true;
}

/** Removes both kinds of saved demo session on sign-out. */
export function clearDemoSession() {
  for (const storageName of ["localStorage", "sessionStorage"] as const) {
    try {
      window[storageName].removeItem(SESSION_KEY);
    } catch {
      // Skip storage blocked by the browser.
    }
  }
}
