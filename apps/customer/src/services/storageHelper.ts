// Small local storage helper used temporarily by services until shared Supabase tables are ready.
// When the team's Supabase tables are created, only the service files need to swap from this helper to Supabase queries.

// Read a JSON list or object from browser storage safely.
export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// Save a JSON list or object to browser storage.
export function writeStore<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

// Remove a key from browser storage.
export function removeStore(key: string): void {
  window.localStorage.removeItem(key);
}
