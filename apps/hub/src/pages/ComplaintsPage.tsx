import { Plus } from "lucide-react";

interface ComplaintsPageProps {
  onReportComplaint?: () => void;
}

export function ComplaintsPage({ onReportComplaint }: ComplaintsPageProps) {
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
        <div className="flex items-center justify-between py-3.5">
          <div>
            <p className="font-bold text-[#111827]">CMP-104 · BBX-90426</p>
            <p className="text-xs text-[#6B7280]">Handover exception on SP-5621</p>
          </div>
          <span className="rounded-full bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">Open</span>
        </div>
        <div className="flex items-center justify-between py-3.5">
          <div>
            <p className="font-bold text-[#111827]">CMP-101 · BBX-90388</p>
            <p className="text-xs text-[#6B7280]">Delayed bus arrival at CMB-01</p>
          </div>
          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">Resolved</span>
        </div>
      </div>
    </div>
  );
}
