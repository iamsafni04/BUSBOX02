// Displays reported hub complaints and provides a link to submit a new one.
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { hubApi } from "../services/hubApi";

interface ComplaintsPageProps {
  onReportComplaint?: () => void;
}

interface ComplaintRow {
  id: string;
  parcel_id: string | null;
  complaint_type: string;
  description: string;
  status: string;
}

// Check a Supabase value before reading its fields.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Use a fallback when a database field is empty or not text.
function readText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

// Convert a complaint row into the fields used by the list.
function mapComplaintRow(value: unknown): ComplaintRow | null {
  if (!isRecord(value)) return null;
  const id = readText(value.id, "");
  if (!id) return null;

  return {
    id,
    parcel_id: typeof value.parcel_id === "string" ? value.parcel_id : null,
    complaint_type: readText(value.complaint_type, "Type unavailable"),
    description: readText(value.description, "Description unavailable"),
    status: readText(value.status, "Status unavailable"),
  };
}

// Loads saved complaints and links to the complaint form.
export function ComplaintsPage({ onReportComplaint }: ComplaintsPageProps) {
  // Store the complaint list and its loading or error state.
  const [rows, setRows] = useState<ComplaintRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hubApi
      .getComplaints()
      .then((data) => {
        if (!active) return;
        setRows(
          data
            .map((value: unknown) => mapComplaintRow(value))
            .filter((row): row is ComplaintRow => row !== null)
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRows([]);
        setLoadError(error instanceof Error ? error.message : "Unable to load complaints.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#111827]">Complaints List</h2>
        <button
          type="button"
          onClick={onReportComplaint}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
        >
          <Plus className="h-4 w-4" />
          <span>Report a Complaint</span>
        </button>
      </div>

      <div className="mt-4 divide-y divide-[#F3F4F6] text-sm">
        {loadError ? (
          <p role="alert" className="py-6 text-center text-sm text-[#B91C1C]">
            {loadError}
          </p>
        ) : isLoading ? (
          <p className="py-6 text-center text-sm text-[#6B7280]">Loading complaints...</p>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#6B7280]">No complaints found.</p>
        ) : (
          rows.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-3.5">
              <div>
                <p className="font-bold text-[#111827]">
                  {c.id} {c.parcel_id ? `· ${c.parcel_id}` : ""}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {c.complaint_type} — {c.description}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  c.status === "Resolved"
                    ? "bg-[#ECFDF5] text-[#059669]"
                    : "bg-[#FEF2F2] text-[#DC2626]"
                }`}
              >
                {c.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
