// Shows the Customer Care conversation and call details over the current portal page.
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { BackIconButton } from "@busbox/ui";
import { EllipsisVertical, X } from "lucide-react";
import headset from "../assets/sign-in/headset.svg";
import logo from "../assets/sign-in/logo.png";
import onlineDot from "../assets/sign-in/online.svg";
import { appendDemoMessage, demoConversation, supportHotline } from "../services/customerCareService";
import "./CustomerCarePanel.css";

export type CustomerCareView = "chat" | "details" | null;

interface CustomerCarePanelProps {
  view: CustomerCareView;
  onViewChange: (view: CustomerCareView) => void;
}

/** Opens either view in the same floating panel and retains the chat while it is closed. */
export function CustomerCarePanel({ view, onViewChange }: CustomerCarePanelProps) {
  const titleId = useId();
  const inputId = useId();
  const [messages, setMessages] = useState(demoConversation);
  const [draft, setDraft] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const launcher = useRef<HTMLElement | null>(null);
  const conversation = useRef<HTMLUListElement>(null);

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

  // Keep the newest message visible without scrolling the underlying page.
  useEffect(() => {
    const list = conversation.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, view]);

  /** Sends a nonempty message to the local preview conversation. */
  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => appendDemoMessage(current, text));
    setDraft("");
  }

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
          onViewChange(view === "details" ? "chat" : null);
        }
      }}
    >
      <header className="customer-care-header">
        {view === "chat" ? (
          <img className="customer-care-logo" src={logo} alt="BusBox" width={36} height={36} />
        ) : (
          <span className="customer-care-badge customer-care-headset"><img src={headset} alt="" /></span>
        )}
        <div className="customer-care-heading">
          <h2 id={titleId} ref={title} tabIndex={-1}>{view === "chat" ? "Customer Care" : "Call details"}</h2>
          <p className="customer-care-status">
            {view === "details" && <img src={onlineDot} alt="" />}
            {view === "chat" ? "Chat preview" : "Phone support"}
          </p>
        </div>
        {view === "chat" ? (
          <div className="customer-care-header-actions">
            <button type="button" className="customer-care-icon-button" aria-label="Customer Care contact details" title="Contact details" onClick={() => onViewChange("details")}>
              <EllipsisVertical size={20} aria-hidden="true" />
            </button>
            <button type="button" className="customer-care-icon-button" aria-label="Close Customer Care" title="Close chat" onClick={() => onViewChange(null)}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <BackIconButton ariaLabel="Back to chat" className="customer-care-back" onClick={() => onViewChange("chat")} />
        )}
      </header>

      {view === "chat" ? (
        <>
          <ul className="customer-care-conversation" ref={conversation} role="log" aria-label="Customer Care conversation" tabIndex={0}>
            {messages.map((message) => (
              <li key={message.id} data-sender={message.sender}>
                <span className="sr-only">{message.sender === "support" ? "Customer Care: " : "You: "}</span>
                {message.text}
              </li>
            ))}
          </ul>
          <div className="customer-care-composer-area">
            <form className="customer-care-composer" onSubmit={sendMessage}>
              <label className="sr-only" htmlFor={inputId}>Message</label>
              <input id={inputId} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type a message…" maxLength={500} />
              <button type="submit" aria-label="Send message" title="Send message" disabled={!draft.trim()}>
                <span aria-hidden="true">↑</span>
              </button>
            </form>
          </div>
        </>
      ) : (
        <div className="customer-care-details">
          <div>
            <h3>We’re here to help</h3>
            <p>Get support with parcel pickups, deliveries, trips, or your account.</p>
          </div>
          <dl className="customer-care-hotline">
            <dt>Operations Support Hotline</dt>
            <dd>{supportHotline.display}</dd>
          </dl>
          <p>Number shown for reference. Have your parcel reference or trip ID ready.</p>
          <a className="customer-care-call" href={supportHotline.href}>Call Support</a>
        </div>
      )}
    </section>
  );
}
