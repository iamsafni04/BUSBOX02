// Direct conductors to real support options without simulating a conversation.
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import logo from "../assets/sign-in/logo.png";
import "./CustomerCarePanel.css";

export type CustomerCareView = "chat" | "details" | null;

interface CustomerCarePanelProps {
  view: CustomerCareView;
  onViewChange: (view: CustomerCareView) => void;
}

/** Offer the appropriate support link for the current page. */
export function CustomerCarePanel({ view, onViewChange }: CustomerCarePanelProps) {
  const titleId = useId();
  const guest = ["/sign-in", "/forgot-password", "/reset-password"].includes(useLocation().pathname);
  const title = useRef<HTMLHeadingElement>(null);
  const launcher = useRef<HTMLElement | null>(null);

  // Move focus into the new view, then return it to the launcher when the panel closes.
  useEffect(() => {
    if (view) {
      if (!launcher.current && document.activeElement instanceof HTMLElement) {
        launcher.current = document.activeElement;
      }
      title.current?.focus({ preventScroll: true });
    } else {
      launcher.current?.focus({ preventScroll: true });
      launcher.current = null;
    }
  }, [view]);

  if (!view) return null;

  return (
    <section
      className="customer-care-panel"
      data-view={view}
      role="dialog"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onViewChange(null);
        }
      }}
    >
      <header className="customer-care-header">
        <img className="customer-care-logo" src={logo} alt="BusBox" width={36} height={36} />
        <div className="customer-care-heading">
          <h2 id={titleId} ref={title} tabIndex={-1}>Customer Care</h2>
        </div>
        <div className="customer-care-header-actions">
            <button type="button" className="customer-care-icon-button" aria-label="Close Customer Care" title="Close Customer Care" onClick={() => onViewChange(null)}>
              <X size={20} aria-hidden="true" />
            </button>
        </div>
      </header>
      <p className="trip-muted">{guest ? "For account access, reset your password or contact your depot administrator." : "Report a parcel or trip issue and track the response in Complaints."}</p>
      <Link className="onboard-value-link" to={guest ? "/forgot-password" : "/complaints"} onClick={() => onViewChange(null)}>{guest ? "Reset password" : "Open complaints"}</Link>
    </section>
  );
}
