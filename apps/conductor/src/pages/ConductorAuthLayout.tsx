// Reuses the BusBox brand panel and Customer Care control across account access screens.
import { useState, type ReactNode } from "react";
import { CustomerCareButton } from "@busbox/ui";
import logo from "../assets/sign-in/logo.png";
import fleetIcon from "../assets/sign-in/fleet.svg";
import shieldIcon from "../assets/sign-in/shield.svg";
import { CustomerCarePanel, type CustomerCareView } from "./CustomerCarePanel";
import "./SignInPage.css";

interface ConductorAuthLayoutProps {
  title: string;
  brandHeadline: string;
  brandDescription: string;
  highlights: readonly [string, string, string];
  recoveryStep?: "forgot" | "reset";
  children: ReactNode;
}

/** Places the current form beside the shared Conductor brand panel. */
export function ConductorAuthLayout({
  title, brandHeadline, brandDescription, highlights, recoveryStep, children,
}: ConductorAuthLayoutProps) {
  const [customerCareView, setCustomerCareView] = useState<CustomerCareView>(null);

  return (
    <main className="conductor-sign-in" data-recovery={recoveryStep}>
      <aside className="sign-in-brand">
        <div className="sign-in-brand__header">
          <img src={logo} alt="" width={48} height={48} />
          <span>BusBox</span>
        </div>
        <div className="sign-in-brand__intro">
          <p className="sign-in-brand__headline">{brandHeadline}</p>
          <p className="sign-in-brand__description">{brandDescription}</p>
          <ul className="sign-in-highlights">
            <li><span className="sign-in-route-icon" aria-hidden="true" />{highlights[0]}</li>
            <li><img src={fleetIcon} alt="" width={18} height={18} />{highlights[1]}</li>
            <li><img src={shieldIcon} alt="" width={18} height={18} />{highlights[2]}</li>
          </ul>
        </div>
        {recoveryStep && <p className="sign-in-brand__copyright">© 2026 BusBox Sri Lanka · Conductor Portal</p>}
      </aside>

      <section className="sign-in-content" aria-labelledby="sign-in-title">
        <p className="sign-in-portal-name">Conductor Portal</p>
        <div className="sign-in-form">
          <h1 id="sign-in-title">{title}</h1>
          {children}
        </div>

        <div className="sign-in-care">
          <CustomerCareButton onClick={() => setCustomerCareView((current) => current ? null : "chat")} />
        </div>
        <CustomerCarePanel view={customerCareView} onViewChange={setCustomerCareView} />
      </section>
    </main>
  );
}
