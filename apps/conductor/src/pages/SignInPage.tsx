// Renders the Conductor sign-in screen and offers local demo access in development.
import { useRef, type FormEvent } from "react";
import { Button, CustomerCareButton } from "@busbox/ui";
import logo from "../assets/sign-in/logo.png";
import fleetIcon from "../assets/sign-in/fleet.svg";
import shieldIcon from "../assets/sign-in/shield.svg";
import { isDemoAuthEnabled } from "../services/demoAuth";
import "./SignInPage.css";

interface SignInPageProps {
  onSignIn: (remember: boolean) => void;
}

/** Shows the brand panel, account access status, and a local help dialog. */
export function SignInPage({ onSignIn }: SignInPageProps) {
  const supportDialog = useRef<HTMLDialogElement>(null);

  /** Starts the development preview using the selected persistence option. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onSignIn(fields.has("remember"));
  }

  return (
    <main className="conductor-sign-in">
      <aside className="sign-in-brand">
        <div className="sign-in-brand__header">
          <img src={logo} alt="" width={48} height={48} />
          <span>BusBox</span>
        </div>
        <div className="sign-in-brand__intro">
          <p className="sign-in-brand__headline">Sri Lanka's Inter-Route B2B Parcel Network</p>
          <p className="sign-in-brand__description">
            Manage regional hubs, bus partners, tariffs, and live parcel movement.
          </p>
          <ul className="sign-in-highlights">
            <li><span className="sign-in-route-icon" aria-hidden="true" />Hub &amp; Inter-City Route Governance</li>
            <li><img src={fleetIcon} alt="" width={18} height={18} />Live Bus Fleet &amp; Parcel Monitoring</li>
            <li><img src={shieldIcon} alt="" width={18} height={18} />Role-Based Security Across All 5 Portals</li>
          </ul>
        </div>
      </aside>

      <section className="sign-in-content" aria-labelledby="sign-in-title">
        <p className="sign-in-portal-name">Conductor Portal</p>
        <div className="sign-in-form">
          <h1 id="sign-in-title">Log in</h1>
          {isDemoAuthEnabled ? (
            <form className="sign-in-demo" onSubmit={handleSubmit}>
              <p className="sign-in-notice">Preview the Conductor Portal without an account.</p>
              <label className="sign-in-remember">
                <input name="remember" type="checkbox" defaultChecked />
                Remember me
              </label>
              <Button className="sign-in-submit" type="submit">Sign in to demo</Button>
            </form>
          ) : (
            <p className="sign-in-notice">Account sign-in is currently unavailable.</p>
          )}
        </div>

        <div className="sign-in-care">
          <CustomerCareButton onClick={() => supportDialog.current?.showModal()} />
        </div>
        <dialog ref={supportDialog} className="sign-in-support" aria-labelledby="sign-in-support-title">
          <h2 id="sign-in-support-title">Customer Care</h2>
          <p>For help signing in, contact your BusBox account administrator.</p>
          <form method="dialog">
            <Button type="submit" variant="outline">Close</Button>
          </form>
        </dialog>
      </section>
    </main>
  );
}
