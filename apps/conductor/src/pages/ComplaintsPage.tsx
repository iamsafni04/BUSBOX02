// Collect customer or parcel complaints and show the conductor's recent reports.
import { useState, type FormEvent } from "react";
import { BackIconButton, Button, StatusBadge } from "@busbox/ui";
import { useLocation, useNavigate } from "react-router-dom";
import type { AssignedTrip } from "../services/assignedTripService";
import { complaintTypes, type ComplaintDetails, type ComplaintReport } from "../services/conductorSupportService";
import { SupportAttachment } from "./SupportAttachment";
import "./SupportPages.css";

interface ComplaintsPageProps {
  trip?: AssignedTrip;
  complaints: ComplaintReport[];
  onSubmit: (details: ComplaintDetails) => void | Promise<boolean>;
  sample?: boolean;
  busy?: boolean;
}

const complaintTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
});

/** Keep the draft until the submission has been acknowledged. */
export function ComplaintsPage({ trip, complaints, onSubmit, sample, busy }: ComplaintsPageProps) {
  const [attachmentName, setAttachmentName] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  /** Interprets the incident timestamp in Sri Lanka time before saving it. */
  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const type = complaintTypes.find((option) => option === fields.get("type"));
    const stop = String(fields.get("stop") ?? "").trim();
    const description = String(fields.get("description") ?? "").trim();
    const occurredAt = new Date(`${fields.get("occurredAt") ?? ""}+05:30`);
    if (!type || !stop || !description || !Number.isFinite(occurredAt.getTime())) {
      setError("Enter a complaint type, stop or hub, date and time, and a description.");
      return;
    }

    const reference = String(fields.get("reference") ?? "").trim().toUpperCase();
    const form = event.currentTarget;
    const saved = await onSubmit({ type, reference, stop, occurredAt: occurredAt.toISOString(), description, attachmentName });
    if (trip) navigate("/notifications");
    else if (saved) form.reset();
  }

  return (
    <div className="support-page">
      {!sample && <BackIconButton ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />}
      <div className="complaints-grid">
        <form className="trip-card support-card" aria-labelledby="complaint-form-title" onSubmit={submitComplaint} onChange={() => setError("")}>
          <div>
            <h2 id="complaint-form-title">Report a complaint</h2>
            {trip && <p className="trip-muted">Trip {trip.tripNumber} · Bus {trip.busRegistration}</p>}
          </div>
          <div className="complaint-fields">
            <div className="support-field">
              <label htmlFor="complaint-type">Complaint type *</label>
              <select id="complaint-type" name="type" defaultValue="" required>
                <option value="" disabled>Select complaint type</option>
                {complaintTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </div>
            <div className="support-field">
              <label htmlFor="complaint-reference">Parcel reference no. (if applicable)</label>
              <input id="complaint-reference" name="reference" maxLength={32} placeholder="e.g. BB-2026-8412" />
            </div>
            <div className="support-field">
              <label htmlFor="complaint-stop">Stop or hub *</label>
              <input id="complaint-stop" name="stop" maxLength={100} placeholder="e.g. Dambulla" required />
            </div>
            <div className="support-field">
              <label htmlFor="complaint-time">Date and time *</label>
              <input id="complaint-time" name="occurredAt" type="datetime-local" required aria-describedby="complaint-time-zone" />
              <p className="trip-muted" id="complaint-time-zone">Sri Lanka time</p>
            </div>
          </div>
          <div className="support-field">
            <label htmlFor="complaint-description">What happened? *</label>
            <textarea id="complaint-description" name="description" maxLength={1000} placeholder="Describe the issue and action taken." required />
          </div>
          {trip && <SupportAttachment label="Evidence (optional)" buttonLabel="Add attachment" emptyText="No attachment selected"
            fileName={attachmentName} onChange={setAttachmentName} />}
          {error && <p className="receive-feedback" data-error="true" role="alert">{error}</p>}
          <div className="complaint-footer">
            <p className="trip-muted">* Required fields</p>
            <Button type="submit" disabled={busy}>Submit complaint</Button>
          </div>
        </form>

        <section className="trip-card support-card complaint-history" aria-labelledby="my-complaints">
          <div>
            <h2 id="my-complaints">My complaints</h2>
            <p className="trip-muted">{complaints.length ? "Recent reports" : "No complaints yet."}</p>
          </div>
          <div>
            {complaints.map((complaint) => (
              <details key={complaint.id} id={complaint.id} open={location.hash === `#${complaint.id}` ? true : undefined}>
                <summary>
                  <div className="trip-card-heading">
                    <span className="complaint-id">{complaint.id}</span>
                    <StatusBadge label={complaint.status} tone={complaint.status === "Resolved" ? "green" : complaint.status === "In review" ? "amber" : "red"} />
                  </div>
                  <strong>{complaint.type}</strong>
                  <p className="trip-muted">
                    {complaint.reference ? `${complaint.reference} · ` : ""}
                    <time dateTime={complaint.occurredAt}>{complaintTime.format(new Date(complaint.occurredAt))}</time>
                  </p>
                </summary>
                <div className="complaint-detail">
                  <p className="trip-muted">{complaint.stop}</p>
                  <p>{complaint.description}</p>
                  {complaint.attachmentName && <p className="trip-muted">Attachment {complaint.attachmentName}</p>}
                </div>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
