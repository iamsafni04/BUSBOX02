import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { hubApi } from "../services/hubApi";

interface ComplaintsPageProps {
  onReportComplaint?: () => void;
}

interface ComplaintRow {
  id: string;
  parcel_id?: string | null;
  complaint_type: string;
  description: string;
  status: string;
}

export function ComplaintsPage({ onReportComplaint }: ComplaintsPageProps) {
  const [rows, setRows] = useState<ComplaintRow[]>([]);

  useEffect(() => {
    let active = true;
    hubApi
      .getComplaints()
      .then((data) => {
        if (active) setRows(data as ComplaintRow[]);
      })
      .catch(() => {
        if (active) setRows([]);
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
        {rows.length === 0 ? (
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
