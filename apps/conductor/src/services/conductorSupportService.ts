// Stores demo breakdown reports, complaints, and notification read states for this tab.
import type { AssignedTrip } from "./assignedTripService";

export const breakdownIssues = [
  "Engine overheating", "Flat tire", "Battery or electrical fault", "Brake issue", "Engine won’t start", "Other",
] as const;
export const complaintTypes = ["Parcel damaged", "Dispatch issue", "Missing parcel label", "Other"] as const;

export interface BreakdownDetails {
  issue: (typeof breakdownIssues)[number];
  issueDetail: string;
  location: string;
  photoName: string;
}

export interface ComplaintDetails {
  type: (typeof complaintTypes)[number];
  reference: string;
  stop: string;
  occurredAt: string;
  description: string;
  attachmentName: string;
}

interface BreakdownReport extends BreakdownDetails {
  id: string;
  submittedAt: string;
}

export interface ComplaintReport extends ComplaintDetails {
  id: string;
  submittedAt: string;
  status: "Submitted" | "In review" | "Resolved";
}

interface SupportState {
  breakdowns: BreakdownReport[];
  complaints: ComplaintReport[];
  readNotificationIds: string[];
}

type NotificationKind = "stop" | "complaint" | "hub" | "delivery" | "breakdown";

export interface ConductorNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  occurredAt: string;
  to: string;
  unread: boolean;
}

const STORAGE_KEY = "busbox.conductor.support";
const emptySupport: SupportState = { breakdowns: [], complaints: [], readNotificationIds: [] };

const sampleComplaints: ComplaintReport[] = [
  {
    id: "CP-2026-0042", type: "Parcel damaged", reference: "BB-2026-8412", stop: "Colombo Central Hub",
    occurredAt: "2026-12-15T10:45:00+05:30", submittedAt: "2026-12-15T10:45:00+05:30",
    description: "The envelope was damaged when the parcel was handed over.", attachmentName: "", status: "In review",
  },
  {
    id: "CP-2026-0038", type: "Dispatch issue", reference: "BB-2026-8414", stop: "Polonnaruwa roadside stop",
    occurredAt: "2026-12-14T14:20:00+05:30", submittedAt: "2026-12-14T14:20:00+05:30",
    description: "The receiver requested a different collection time.", attachmentName: "", status: "Submitted",
  },
  {
    id: "CP-2026-0031", type: "Missing parcel label", reference: "BB-2026-8406", stop: "Dambulla",
    occurredAt: "2026-12-12T09:10:00+05:30", submittedAt: "2026-12-12T09:10:00+05:30",
    description: "The hub replaced the missing label.", attachmentName: "", status: "Resolved",
  },
];

/** Restores the tab's support records and falls back to the sample data if storage fails. */
export function loadConductorSupport(): SupportState {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<SupportState> | null;
    if (!saved || !Array.isArray(saved.complaints) || !Array.isArray(saved.breakdowns) || !Array.isArray(saved.readNotificationIds)) {
      return emptySupport;
    }
    return {
      complaints: saved.complaints.filter((report) =>
        typeof report?.id === "string" && Number.isFinite(Date.parse(report.submittedAt)) && Number.isFinite(Date.parse(report.occurredAt))),
      breakdowns: saved.breakdowns.filter((report) =>
        typeof report?.id === "string" && Number.isFinite(Date.parse(report.submittedAt))),
      readNotificationIds: saved.readNotificationIds.filter((id) => typeof id === "string"),
    };
  } catch {
    return emptySupport;
  }
}

/** Saves demo records in the current browser tab without uploading reports or attachments. */
export function saveConductorSupport(state: SupportState) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The in-memory demo still works when browser storage is unavailable.
  }
}

/** Returns the next incident reference shown on the breakdown form. */
export function getNextIncidentId(reportCount: number) {
  return `BR-${String(15 + reportCount).padStart(3, "0")}`;
}

/** Adds a breakdown report to the current trip. */
export function recordBreakdown(state: SupportState, details: BreakdownDetails, submittedAt: string): SupportState {
  const report = { ...details, submittedAt, id: getNextIncidentId(state.breakdowns.length) };
  return { ...state, breakdowns: [report, ...state.breakdowns] };
}

/** Records a complaint with an initial Submitted status. */
export function recordComplaint(state: SupportState, details: ComplaintDetails, submittedAt: string): SupportState {
  const id = `CP-${submittedAt.slice(0, 4)}-${String(43 + state.complaints.length).padStart(4, "0")}`;
  const report: ComplaintReport = { ...details, submittedAt, id, status: "Submitted" };
  return { ...state, complaints: [report, ...state.complaints] };
}

/** Returns recent complaints together with the Figma sample records. */
export function getMyComplaints(state: SupportState) {
  return [...state.complaints, ...sampleComplaints];
}

/** Marks an opened notification once and leaves the other notifications unread. */
export function markNotificationRead(state: SupportState, id: string): SupportState {
  if (state.readNotificationIds.includes(id)) return state;
  return { ...state, readNotificationIds: [...state.readNotificationIds, id] };
}

/** Links recent operational alerts to the relevant portal screens. */
export function getConductorNotifications(state: SupportState, trip: AssignedTrip): ConductorNotification[] {
  const notifications: ConductorNotification[] = [
    {
      id: "next-stop", kind: "stop", title: `${trip.nextStop.place} is your next stop`,
      detail: `Trip ${trip.tripNumber} · Estimated arrival at ${trip.nextStop.plannedTime}.`,
      occurredAt: "2026-12-15T10:15:00+05:30", to: "/trip/stops", unread: true,
    },
    {
      id: "complaint-review", kind: "complaint", title: "Complaint CP-2026-0042 is in review",
      detail: "Your parcel damage report for BB-2026-8412 is being reviewed.",
      occurredAt: "2026-12-15T10:02:00+05:30", to: "/complaints#CP-2026-0042", unread: true,
    },
    {
      id: "hub-intake", kind: "hub", title: "Parcel received from Colombo Central Hub",
      detail: `BB-2026-8412 was accepted into custody for trip ${trip.tripNumber}.`,
      occurredAt: "2026-12-15T07:05:00+05:30", to: "/receive/hub", unread: true,
    },
    {
      id: "roadside-dispatch", kind: "delivery", title: "Roadside dispatch completed",
      detail: "Parcel BB-2026-8408 was marked delivered at Polonnaruwa.",
      occurredAt: "2026-12-14T11:20:00+05:30", to: "/delivered", unread: false,
    },
    {
      id: "complaint-submitted", kind: "complaint", title: "Complaint CP-2026-0038 submitted",
      detail: "Your dispatch report for BB-2026-8414 is awaiting review.",
      occurredAt: "2026-12-14T09:40:00+05:30", to: "/complaints#CP-2026-0038", unread: false,
    },
  ];

  for (const complaint of state.complaints) {
    notifications.push({
      id: `complaint-${complaint.id}`, kind: "complaint", title: `Complaint ${complaint.id} submitted`,
      detail: `${complaint.type} · ${complaint.stop}`,
      occurredAt: complaint.submittedAt, to: `/complaints#${complaint.id}`, unread: true,
    });
  }
  for (const report of state.breakdowns) {
    notifications.push({
      id: `breakdown-${report.id}`, kind: "breakdown", title: `Breakdown incident ${report.id} saved`,
      detail: `${report.issue} · ${trip.tripNumber}`,
      occurredAt: report.submittedAt, to: "/breakdown", unread: true,
    });
  }

  return notifications
    .sort((first, second) => Date.parse(second.occurredAt) - Date.parse(first.occurredAt))
    .map((notification) => ({
      ...notification,
      unread: notification.unread && !state.readNotificationIds.includes(notification.id),
    }));
}
