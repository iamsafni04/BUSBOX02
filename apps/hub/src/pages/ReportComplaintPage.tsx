import { useEffect, useState } from "react";
import { ArrowLeft, Paperclip } from "lucide-react";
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

export function ReportComplaintPage({ onBack }: ReportComplaintPageProps) {
  const [submitted, setSubmitted] = useState(false);
  const [complaintType, setComplaintType] = useState("");
  const [parcelId, setParcelId] = useState("");
  const [stopOrHub, setStopOrHub] = useState("");
  const [description, setDescription] = useState("");
  const [MY_COMPLAINTS, setMyComplaints] = useState<ComplaintSummary[]>([]);

  useEffect(() => {
    let active = true;
    hubApi
      .getComplaints()
      .then((rows) => {
        if (!active) return;
        setMyComplaints(
          rows.slice(0, 5).map((r: Record<string, unknown>) => ({
            id: String(r.id),
            title: String(r.complaint_type ?? "Complaint"),
            meta: `${String(r.parcel_id ?? "General")} · ${new Date(String(r.created_at)).toLocaleDateString()}`,
            status: String(r.status ?? "Submitted"),
            badge:
              r.status === "Resolved"
                ? "bg-[#ECFDF5] text-[#059669]"
                : r.status === "In review"
                  ? "bg-[#FEF3C7] text-[#D97706]"
                  : "bg-[#FEF2F2] text-[#DC2626]",
          }))
        );
      })
      .catch(() => {
        if (active) setMyComplaints([]);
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
          <p className="mt-0.5 text-xs text-[#6B7280]">Trip BB-T204 · Bus WP NC-4521</p>

          {submitted ? (
            <div className="mt-5 rounded-xl bg-[#ECFDF5] p-4 text-sm font-semibold text-[#059669]">
              Complaint submitted successfully.
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await hubApi.submitComplaint({
                  parcelId,
                  complaintType,
                  stopOrHub,
                  description,
                });
                setSubmitted(true);
              }}
              className="mt-5 space-y-4"
            >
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

                <div>
                  <label className="block text-xs font-semibold text-[#111827]">Date and time *</label>
                  <input
                    type="text"
                    required
                    placeholder="DD/MM/YYYY, HH:MM"
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827]">What happened? *</label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue and action taken."
                  className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#111827]">Evidence (optional)</p>
                  <p className="text-xs text-[#6B7280]">Add a photo or document as evidence.</p>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-4 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Add attachment</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#6B7280]">* Required fields</span>
                <button
                  type="submit"
                  className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
                >
                  Submit complaint
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: My complaints */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">My complaints</h3>
          <p className="mt-0.5 text-xs text-[#6B7280]">Recent reports · Sample data</p>

          <div className="mt-4 divide-y divide-[#F3F4F6]">
            {MY_COMPLAINTS.map((c) => (
              <div key={c.id} className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827]">{c.id}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.badge}`}>{c.status}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#111827]">{c.title}</p>
                <p className="mt-0.5 text-xs text-[#6B7280]">{c.meta}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
