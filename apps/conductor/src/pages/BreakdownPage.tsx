// Reports a bus breakdown using the current location or a demo location.
import { useState, type FormEvent } from "react";
import { BackIconButton, Button } from "@busbox/ui";
import { Link, useNavigate } from "react-router-dom";
import pinIcon from "../assets/support/pin.svg";
import photoIcon from "../assets/support/photo.svg";
import type { AssignedTrip } from "../services/assignedTripService";
import { breakdownIssues, getNextIncidentId, type BreakdownDetails } from "../services/conductorSupportService";
import { SupportAttachment } from "./SupportAttachment";
import "./SupportPages.css";

interface BreakdownPageProps {
  trip: AssignedTrip;
  reports: Array<BreakdownDetails & { id: string }>;
  onSave: (details: BreakdownDetails) => void;
}

/** Captures the report locally and shows the last saved incident after refresh. */
export function BreakdownPage({ trip, reports, onSave }: BreakdownPageProps) {
  const [location, setLocation] = useState("");
  const [pinning, setPinning] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [issue, setIssue] = useState<BreakdownDetails["issue"]>(breakdownIssues[0]);
  const [issueDetail, setIssueDetail] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const navigate = useNavigate();
  const incidentId = getNextIncidentId(reports.length);
  const latest = reports[0];

  /** Asks the browser for location only when the conductor selects the pin action. */
  function pinLiveLocation() {
    setFeedback(null);
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Live location is unavailable. Use the trip location to continue.");
      return;
    }
    setPinning(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`);
        setPinning(false);
      },
      () => {
        setPinning(false);
        setLocationError("Location could not be pinned. Allow location access or use the trip location.");
      },
      { timeout: 8000 },
    );
  }

  /** Validates a location and issue, then resets the draft after saving. */
  function saveIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!location || (issue === "Other" && !issueDetail.trim())) {
      setFeedback({ error: true, text: !location ? "Pin a location before saving the incident." : "Describe the reported issue." });
      return;
    }
    onSave({ issue, issueDetail: issue === "Other" ? issueDetail.trim() : "", location, photoName });
    setFeedback({ error: false, text: `Incident ${incidentId} saved in this browser.` });
    setLocation("");
    setLocationError("");
    setIssue(breakdownIssues[0]);
    setIssueDetail("");
    setPhotoName("");
  }

  return (
    <div className="support-page">
      <BackIconButton className="support-mobile-back" ariaLabel="Back to dashboard" onClick={() => navigate("/dashboard")} />
      <form className="trip-card support-card" onSubmit={saveIncident} aria-labelledby="breakdown-title">
        <div>
          <h2 id="breakdown-title">Breakdown incident {incidentId}</h2>
          <p className="trip-muted">Pin your location and describe what happened.</p>
        </div>

        <div className="support-field">
          <label htmlFor="breakdown-location">Location</label>
          <div className="support-input-row">
            <input id="breakdown-location" className="support-field-value" value={location} readOnly placeholder="No location pinned" />
            <Button type="button" variant="outline" icon={<img src={pinIcon} alt="" />} disabled={pinning} onClick={pinLiveLocation}>
              {pinning ? "Pinning location…" : "Pin live location"}
            </Button>
          </div>
          <div className="support-inline">
            <p className="trip-muted">Use your current position to mark where the bus broke down.</p>
            <button type="button" className="support-text-action" disabled={pinning} onClick={() => {
              setLocation(`Near ${trip.currentLocation}`);
              setLocationError("");
              setFeedback(null);
            }}>Use trip location</button>
          </div>
          {locationError && <p className="support-error" role="alert">{locationError}</p>}
        </div>

        <div className="support-field breakdown-issue">
          <label htmlFor="breakdown-issue">Reported issue</label>
          <select id="breakdown-issue" value={issue} onChange={(event) => {
            setIssue(event.target.value as BreakdownDetails["issue"]);
            setFeedback(null);
          }}>
            {breakdownIssues.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        {issue === "Other" && (
          <div className="support-field">
            <label htmlFor="breakdown-detail">Describe the issue</label>
            <textarea id="breakdown-detail" value={issueDetail} onChange={(event) => {
              setIssueDetail(event.target.value);
              setFeedback(null);
            }} maxLength={500} required />
          </div>
        )}

        <SupportAttachment key={incidentId} label="Photo (optional)" buttonLabel="Add photo" emptyText="No photo attached"
          fileName={photoName} imageOnly icon={<img src={photoIcon} alt="" />} onChange={setPhotoName} />

        {feedback && <p className="receive-feedback" data-error={feedback.error} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
        <div><Button type="submit" disabled={pinning}>Save Incident</Button></div>
      </form>

      {latest && (
        <section className="trip-card support-card" aria-labelledby="latest-breakdown">
          <div className="trip-card-heading">
            <h2 id="latest-breakdown">Last saved incident</h2>
            <Link className="onboard-value-link" to="/notifications">View notifications</Link>
          </div>
          <p>{latest.id} · {latest.issueDetail || latest.issue} · {latest.location}</p>
          {latest.photoName && <p className="trip-muted">Photo {latest.photoName}</p>}
        </section>
      )}
    </div>
  );
}
