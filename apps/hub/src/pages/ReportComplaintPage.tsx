// Submits hub complaints and displays recent complaint summaries.
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { hubApi } from "../services/hubApi";

interface ReportComplaintPageProps {
  onBack?: () => void;
}

interface ComplaintSummary {
  id: string;
  title: string;
  meta: string;
  status: string;
  badge: string;
}

// Check a Supabase value before reading its fields.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Use a fallback when a complaint field is empty or not text.
function readText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

// Format a complaint date or show a fallback for invalid values.
function formatComplaintDate(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}

// Convert a database row into the short summary shown on this page.
function mapComplaintSummary(value: unknown): ComplaintSummary | null {
  if (!isRecord(value)) return null;
  const id = readText(value.id, "");
  if (!id) return null;

  const status = readText(value.status, "Submitted");
  return {
    id,
    title: readText(value.complaint_type, "Complaint"),
    meta: `${readText(value.parcel_id, "General")} · ${formatComplaintDate(value.created_at)}`,
    status,
    badge:
      status === "Resolved"
        ? "bg-[#ECFDF5] text-[#059669]"
        : status === "In review"
          ? "bg-[#FEF3C7] text-[#D97706]"
          : "bg-[#FEF2F2] text-[#DC2626]",
  };
}

// Submits a complaint and loads the operator's recent complaint summaries.
export function ReportComplaintPage({ onBack }: ReportComplaintPageProps) {
  // Keep the form fields, submission feedback, and recent complaint list.
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [complaintType, setComplaintType] = useState("");
  const [parcelId, setParcelId] = useState("");
  const [stopOrHub, setStopOrHub] = useState("");
  const [description, setDescription] = useState("");
  const [myComplaints, setMyComplaints] = useState<ComplaintSummary[]>([]);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(true);
  const [complaintsLoadError, setComplaintsLoadError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await hubApi.submitComplaint({
        parcelId,
        complaintType,
        stopOrHub,
        description,
      });
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to submit the complaint.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    let active = true;
    setIsLoadingComplaints(true);
    setComplaintsLoadError(null);
    hubApi
      .getComplaints()
      .then((rows) => {
        if (!active) return;
        setMyComplaints(
          rows
            .slice(0, 5)
            .map((value: unknown) => mapComplaintSummary(value))
            .filter((summary): summary is ComplaintSummary => summary !== null)
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMyComplaints([]);
        setComplaintsLoadError(
          error instanceof Error ? error.message : "Unable to load recent complaints."
        );
      })
      .finally(() => {
        if (active) setIsLoadingComplaints(false);
      });
    return () => {
      active = false;
    };
  }, [submitted]);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Complaints</span>
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Report a complaint form */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-[#111827]">Report a complaint</h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Report an issue at your hub or reference a parcel if applicable.
          </p>

          {submitted ? (
            <div aria-live="polite" className="mt-5 rounded-xl bg-[#ECFDF5] p-4 text-sm font-semibold text-[#059669]">
              Complaint submitted successfully.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {submitError && (
                <p role="alert" className="rounded-xl bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
                  {submitError}
                </p>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#111827]">Complaint type *</label>
                  <select
                    required
                    value={complaintType}
                    onChange={(e) => setComplaintType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#374151] focus:border-[#DC2626] focus:outline-none"
                  >
                    <option value="" disabled>
                      Select complaint type
                    </option>
                    <option value="Parcel damaged">Parcel damaged</option>
                    <option value="Dispatch issue">Dispatch issue</option>
                    <option value="Missing parcel label">Missing parcel label</option>
                    <option value="Delayed arrival">Delayed arrival</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827]">Parcel reference no. (if applicable)</label>
                  <input
                    type="text"
                    value={parcelId}
                    onChange={(e) => setParcelId(e.target.value)}
                    placeholder="e.g. BBX-90421"
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827]">Stop or hub *</label>
                  <input
                    type="text"
                    required
                    value={stopOrHub}
                    onChange={(e) => setStopOrHub(e.target.value)}
                    placeholder="e.g. CMB-01"
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827]">What happened, and when? *</label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue, when it occurred, and any action taken."
                  className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#111827]">Attachments unavailable</p>
                  <p className="text-xs text-[#6B7280]">
                    File uploads are not supported yet. Include relevant evidence details in the description.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#6B7280]">* Required fields</span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Submitting..." : "Submit complaint"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Recent complaints */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">Recent complaints</h3>
          <p className="mt-0.5 text-xs text-[#6B7280]">Latest reports</p>

          <div className="mt-4 divide-y divide-[#F3F4F6]">
            {complaintsLoadError ? (
              <p role="alert" className="py-3.5 text-sm text-[#B91C1C]">
                {complaintsLoadError}
              </p>
            ) : isLoadingComplaints ? (
              <p className="py-3.5 text-sm text-[#6B7280]">Loading recent complaints...</p>
            ) : myComplaints.length > 0 ? myComplaints.map((c) => (
              <div key={c.id} className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827]">{c.id}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.badge}`}>{c.status}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#111827]">{c.title}</p>
                <p className="mt-0.5 text-xs text-[#6B7280]">{c.meta}</p>
              </div>
            )) : (
              <p className="py-3.5 text-sm text-[#6B7280]">No recent complaints found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
