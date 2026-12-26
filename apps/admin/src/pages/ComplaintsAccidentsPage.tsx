// Complaints, Conductor Accidents & Customer Care desk matching Figma 10 — Admin Complaints, Accidents & Care.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Headphones, MessageSquareWarning } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminIncident } from "../services/adminData";

interface ComplaintsAccidentsPageProps {
  incidents: AdminIncident[];
  onResolveIncident: (id: string) => void;
}

/**
 * Unifies urgent conductor road accidents, customer complaints, and customer care tickets in one desk.
 */
export function ComplaintsAccidentsPage({
  incidents,
  onResolveIncident,
}: ComplaintsAccidentsPageProps) {
  const [filter, setFilter] = useState<"All" | AdminIncident["type"]>("All");

  const filtered = incidents.filter((i) => filter === "All" || i.type === filter);
  const openAccidents = incidents.filter((i) => i.type === "Conductor Accident" && i.status !== "Resolved").length;
  const openComplaints = incidents.filter((i) => i.type === "Customer Complaint" && i.status !== "Resolved").length;
  const openCare = incidents.filter((i) => i.type === "Customer Care" && i.status !== "Resolved").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Active Road Accidents" value={openAccidents} helper="Urgent conductor safety alerts" icon={<AlertTriangle className="h-5 w-5" />} />
        <KpiCard label="Open Customer Complaints" value={openComplaints} helper="Parcel damage or delay disputes" icon={<MessageSquareWarning className="h-5 w-5" />} />
        <KpiCard label="Customer Care Tickets" value={openCare} helper="Live hotline & OTP requests" icon={<Headphones className="h-5 w-5" />} />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {(["All", "Conductor Accident", "Customer Complaint", "Customer Care"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                filter === tab ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-8 text-center text-xs text-[#6B7280]">
              No open complaints, breakdowns, or exceptions recorded.
            </div>
          ) : (
            filtered.map((inc) => (
              <div
                key={inc.id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                  inc.type === "Conductor Accident" && inc.status !== "Resolved"
                    ? "border-red-200 bg-[#FEF2F2]/70"
                    : "border-[#E5E7EB] bg-[#F8FAFC]"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-[#111827]">{inc.reference}</span>
                    <StatusBadge
                      label={inc.type}
                      tone={inc.type === "Conductor Accident" ? "red" : inc.type === "Customer Complaint" ? "amber" : "blue"}
                    />
                    <StatusBadge
                      label={inc.status}
                      tone={inc.status === "Resolved" ? "green" : inc.severity === "Urgent" ? "red" : "amber"}
                    />
                  </div>
                  <div className="text-sm font-bold text-[#111827]">{inc.title}</div>
                  <div className="text-xs text-[#6B7280]">
                    Reported by <strong>{inc.reporter}</strong> · {inc.location} · {inc.reportedAt}
                  </div>
                </div>

                <div>
                  {inc.status === "Resolved" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Resolved
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      className="px-3.5 py-2 text-xs"
                      onClick={() => onResolveIncident(inc.id)}
                    >
                      {inc.type === "Conductor Accident" ? "Dispatch Backup & Resolve" : "Mark Resolved"}
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
