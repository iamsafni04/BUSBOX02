// Share confirmed account details, notification state and complaint history across portal pages.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Button } from "@busbox/ui";
import type { ConductorSession } from "../services/conductorAuth";
import { requestCenter, sampleCenter, updateSample, type Center, type Change } from "../services/supportCenter";
import { NotificationsPage } from "./NotificationsPage";
import { ComplaintsPage } from "./ComplaintsPage";

/** Keep live account state in memory and ignore responses after logout. */
export function useSupportCenter(session: ConductorSession | null, preview = false) {
  const sample = import.meta.env.DEV && preview;
  const [data, setData] = useState<Center | undefined>(() => sample ? sampleCenter() : undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pending = useRef<AbortController | null>(null);
  const retry = useRef<{ body: string; key: string } | null>(null);

  /** Serialize changes and keep the same idempotency key for an unconfirmed retry. */
  async function run(change?: Change) {
    if (pending.current || (!sample && !session)) return false;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const body = JSON.stringify(change);
      if (change && retry.current?.body !== body) retry.current = { body, key: crypto.randomUUID() };
      const next = sample ? (change && data ? updateSample(data, change) : sampleCenter())
        : await requestCenter(session!, controller.signal, change, change ? retry.current?.key : undefined);
      if (controller.signal.aborted) return false;
      setData(next);
      if (change) {
        retry.current = null;
        setNotice({ PROFILE: "Profile saved.", PREFERENCES: "Preferences saved.", READ: "Notifications updated.",
          COMPLAINT: "Complaint submitted." }[change.action]);
      }
      return true;
    } catch {
      if (!controller.signal.aborted) setError(change ? "Update not confirmed. Check your connection before retrying."
        : "Account services unavailable. Check your connection or contact the team administrator.");
      return false;
    } finally {
      if (pending.current === controller) { pending.current = null; setBusy(false); }
    }
  }

  useEffect(() => {
    if (session && !sample) void run();
    return () => { pending.current?.abort(); pending.current = null; };
  }, [session, sample]);
  return { data, busy, error, notice, run, sample, session };
}

/** Render only fictional records in the development preview. */
export function SupportPreview() {
  const center = useSupportCenter(null, true);
  return <main className="revenue-preview support-page">
    <div className="trip-card support-card"><h1>Conductor support preview</h1>
      <p>Sample data only. Changes disappear on reload.</p><Link to="/sign-in">Back to sign in</Link>
    </div>
    <SupportCenter center={center} />
  </main>;
}

/** Use the same controls in the sample and authenticated portal. */
export function SupportCenter({ center, onSignOut }: { center: ReturnType<typeof useSupportCenter>; onSignOut?: () => void }) {
  const { data, busy, error, notice, run, sample, session } = center;
  const section = useLocation().pathname.split("/").pop();
  const base = sample ? "/preview/support" : "";
  const [validation, setValidation] = useState("");
  const unread = data?.notifications.filter(n => n.unread).map(n => n.id) ?? [];
  const tabs = { notifications: "Notifications", complaints: "Complaints", account: "Profile", settings: "Preferences" };

  /** Never let a conductor edit their verified email, role or account status. */
  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const displayName = String(fields.get("name") ?? "").trim();
    const phone = String(fields.get("phone") ?? "").trim();
    if (!displayName || (phone && (!/^\+?[\d ().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))))) {
      setValidation("Enter a name and a phone number with 7–15 digits, or leave the phone blank.");
      return;
    }
    setValidation("");
    void run({ action: "PROFILE", profile: { displayName, phone } });
  }

  return <div className="support-page">
    <nav className="trip-card support-tabs" aria-label="Conductor account">
      {Object.entries(tabs).map(([path, label]) => <NavLink key={path} to={base + "/" + path}>
        {label}{path === "notifications" && unread.length ? ` (${unread.length})` : ""}
      </NavLink>)}
      {!sample && <Button variant="outline" disabled={busy} onClick={() => void run()}>{error ? "Retry" : "Refresh"}</Button>}
    </nav>
    {error && <p role="alert" className="support-error">{error}</p>}
    {(busy || notice) && <p role="status">{busy ? "Updating…" : notice}</p>}
    {data && <div className="support-page" inert={busy}>
      {section === "notifications" && <>
        {!!unread.length && <div><Button variant="outline" onClick={() => void run({ action: "READ", ids: unread })}>Mark all as read</Button></div>}
        <NotificationsPage notifications={data.notifications} sample={sample} onRead={id => run({ action: "READ", ids: [id] })} />
      </>}
      {section === "complaints" && <ComplaintsPage sample={sample} complaints={data.complaints} busy={busy}
        onSubmit={complaint => run({ action: "COMPLAINT", complaint })} />}
      {section === "account" && <form className="trip-card support-card" key={JSON.stringify(data.profile)} onSubmit={saveProfile}>
        <h2>Profile details</h2><p>Conductor · {session?.email ?? "sample@example.invalid"}</p>
        <div className="support-field"><label htmlFor="profile-name">Display name</label>
          <input id="profile-name" name="name" defaultValue={data.profile.displayName} required maxLength={60} /></div>
        <div className="support-field"><label htmlFor="profile-phone">Phone number (optional)</label>
          <input id="profile-phone" name="phone" type="tel" defaultValue={data.profile.phone} maxLength={25} /></div>
        {validation && <p role="alert" className="support-error">{validation}</p>}
        <div><Button type="submit">Save changes</Button></div>
      </form>}
      {section === "settings" && <form className="trip-card support-card" key={JSON.stringify(data.preferences)} onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void run({ action: "PREFERENCES", preferences: { tripUpdates: fields.has("tripUpdates"),
          parcelHandovers: fields.has("parcelHandovers"), complaintUpdates: fields.has("complaintUpdates") } });
      }}>
        <h2>Notification preferences</h2><p className="trip-muted">Choose which unread alerts light the bell. All alerts stay in your inbox.</p>
        {(["tripUpdates", "parcelHandovers", "complaintUpdates"] as const).map((key, i) =>
          <label key={key}><input type="checkbox" name={key} defaultChecked={data.preferences[key]} /> {["Trip updates", "Parcel handovers", "Complaint updates"][i]}</label>)}
        <div><Button type="submit">Save preferences</Button></div>
      </form>}
    </div>}
    {!sample && section === "account" && <div className="trip-card support-tabs">
      <Link to="/forgot-password" state={{ returnTo: "/account" }}>Reset password</Link>
      <Link to="/revenue/transactions">View transactions</Link>
      <Button variant="outline" onClick={onSignOut}>Sign out</Button>
    </div>}
  </div>;
}
