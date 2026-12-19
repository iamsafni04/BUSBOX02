// Lets a conductor edit demo profile details and decide which alerts light the bell.
import { useState, type FormEvent } from "react";
import { BackIconButton, Button } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import switchOn from "../assets/account/switch-on.svg";
import switchOff from "../assets/account/switch-off.svg";
import transactionArrow from "../assets/account/transaction-arrow.svg";
import {
  DEMO_ACCOUNT_EMAIL, DEMO_MISSING_DELIVERY_COUNT, type ConductorPreferences, type ConductorProfile,
} from "../services/conductorAccountService";
import "./AccountPages.css";

const notificationOptions = [
  { key: "tripUpdates", label: "Trip updates", description: "Route changes and updates to upcoming stops." },
  { key: "parcelHandovers", label: "Parcel handovers", description: "Pickup and dispatch alerts." },
  { key: "complaintUpdates", label: "Complaint updates", description: "Complaint status alerts." },
] as const;

const reportAmount = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Saves alert preferences while keeping every item visible in notification history. */
export function SettingsPage({
  preferences, onSave,
}: {
  preferences: ConductorPreferences;
  onSave: (preferences: ConductorPreferences) => void;
}) {
  const [draft, setDraft] = useState(preferences);
  const navigate = useNavigate();

  /** Applies the edited preferences and returns to the dashboard. */
  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(draft);
    navigate("/dashboard", { state: { confirmation: "Notification preferences saved." } });
  }

  return (
    <div className="account-page">
      <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <div className="account-grid">
        <form className="trip-card account-card" onSubmit={savePreferences} aria-labelledby="settings-notifications">
          <div>
            <h2 id="settings-notifications">Notifications</h2>
            <p className="trip-muted">Choose which alerts light the notification bell.</p>
          </div>
          <div className="account-switch-list">
            {notificationOptions.map((option) => (
              <div className="account-switch-row" key={option.key}>
                <div>
                  <p id={`setting-${option.key}`}>{option.label}</p>
                  <p className="trip-muted" id={`setting-${option.key}-details`}>{option.description}</p>
                </div>
                <button
                  type="button" role="switch" className="account-switch" aria-checked={draft[option.key]}
                  aria-labelledby={`setting-${option.key}`} aria-describedby={`setting-${option.key}-details`}
                  onClick={() => setDraft((current) => ({ ...current, [option.key]: !current[option.key] }))}
                >
                  <span aria-hidden="true">{draft[option.key] ? "On" : "Off"}</span>
                  <img src={draft[option.key] ? switchOn : switchOff} alt="" />
                </button>
              </div>
            ))}
          </div>
          <div className="account-save"><Button type="submit">Save preferences</Button></div>
        </form>

        <section className="trip-card account-card" aria-labelledby="regional-preferences">
          <div>
            <h2 id="regional-preferences">Regional preferences</h2>
            <p className="trip-muted">Language and time format for this portal.</p>
          </div>
          <dl className="account-facts">
            <div><dt>Display language</dt><dd>English</dd></div>
            <div><dt>Time zone</dt><dd>Sri Lanka (UTC+05:30)</dd></div>
          </dl>
          <Link className="onboard-value-link" to="/account">View account</Link>
        </section>
      </div>
    </div>
  );
}

interface AccountPageProps {
  profile: ConductorProfile;
  deliveryCount: number;
  complaintCount: number;
  netRevenueLkr: number;
  onSave: (profile: ConductorProfile) => void;
  onSignOut: () => void;
}

/** Shows profile, portal access, password recovery, and the trip's demo delivery report. */
export function AccountPage({ profile, deliveryCount, complaintCount, netRevenueLkr, onSave, onSignOut }: AccountPageProps) {
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const initials = profile.displayName.split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

  /** Validates and saves editable profile fields without changing the portal role. */
  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const displayName = String(fields.get("displayName") ?? "").trim();
    const phone = String(fields.get("phone") ?? "").trim();
    if (!displayName) {
      setError("Enter a display name.");
      return;
    }
    if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
      setError("Enter a phone number with 7 to 15 digits or leave it empty.");
      return;
    }
    onSave({ displayName, phone });
    navigate("/dashboard", { state: { confirmation: "Account changes saved." } });
  }

  return (
    <div className="account-page">
      <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <div className="account-grid">
        <form className="trip-card account-card" onSubmit={saveProfile} onChange={() => setError("")} aria-labelledby="profile-details">
          <div className="account-identity">
            <span className="account-avatar" aria-hidden="true">{initials}</span>
            <div><p>{profile.displayName}</p><p className="trip-muted">Conductor</p></div>
            <Button className="account-mobile-sign-out" type="button" variant="outline" onClick={onSignOut}>Sign out</Button>
          </div>
          <div>
            <h2 id="profile-details">Profile details</h2>
            <p className="trip-muted">Update your display name and contact number.</p>
          </div>
          <div className="account-profile-fields">
            <div className="account-field">
              <label htmlFor="account-display-name">Display name</label>
              <input id="account-display-name" name="displayName" defaultValue={profile.displayName} required maxLength={60} />
            </div>
            <div className="account-field">
              <label htmlFor="account-phone">Phone number (optional)</label>
              <input id="account-phone" name="phone" type="tel" defaultValue={profile.phone} placeholder="Enter phone number" maxLength={25} />
            </div>
          </div>
          {error && <p className="receive-feedback" data-error="true" role="alert">{error}</p>}
          <div className="account-save"><Button type="submit">Save changes</Button></div>
        </form>

        <div className="account-side">
          <section className="trip-card account-card" aria-labelledby="portal-access">
            <div><h2 id="portal-access">Portal access</h2></div>
            <dl className="account-facts">
              <div><dt>Registered email</dt><dd>{DEMO_ACCOUNT_EMAIL}</dd></div>
              <div><dt>Role</dt><dd>Conductor</dd></div>
            </dl>
          </section>
          <section className="trip-card account-card" aria-labelledby="account-security">
            <div><h2 id="account-security">Account security</h2><p className="trip-muted">Preview password recovery.</p></div>
            <Link className="trip-stops-link account-reset-link" to="/forgot-password" state={{ returnTo: "/account" }}>Reset password</Link>
          </section>
        </div>
      </div>

      <section className="trip-card account-card" aria-labelledby="account-delivery-report">
        <div className="trip-card-heading">
          <div><h2 id="account-delivery-report">Delivery report</h2></div>
          <Link className="account-transaction-link" to="/revenue/transactions"><img src={transactionArrow} alt="" />View transactions</Link>
        </div>
        <dl className="account-report-metrics">
          <div><dt>Successful deliveries</dt><dd>{deliveryCount}</dd></div>
          <div><dt>Missing deliveries</dt><dd>{DEMO_MISSING_DELIVERY_COUNT}</dd></div>
          <div><dt>Amount to collect</dt><dd>LKR {reportAmount.format(netRevenueLkr)}</dd></div>
          <div><dt><Link className="onboard-value-link" to="/complaints">Complaints</Link></dt><dd>{complaintCount}</dd></div>
        </dl>
      </section>
    </div>
  );
}
