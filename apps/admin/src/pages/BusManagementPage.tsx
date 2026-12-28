// Admin Bus Management Operators screen for provisioning bus.busbox.lk logins and governing fleet partner companies.
import { useState } from "react";
import { Building2, Bus, CheckCircle2, Plus, Search, ShieldCheck } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminBusOperator } from "../services/adminData";

interface BusManagementPageProps {
  operators: AdminBusOperator[];
  onOpenAddBusOperator: () => void;
  onUpdateApproval: (operatorId: string, status: "APPROVED" | "SUSPENDED") => void;
}

/**
 * Allows the Admin to create Bus Management user accounts (email, password, BR, NTC permit) and approve/suspend operators.
 */
export function BusManagementPage({
  operators,
  onOpenAddBusOperator,
  onUpdateApproval,
}: BusManagementPageProps) {
  const [search, setSearch] = useState("");

  const filtered = operators.filter((op) => {
    const q = search.toLowerCase();
    return (
      op.companyName.toLowerCase().includes(q) ||
      op.managerName.toLowerCase().includes(q) ||
      op.email.toLowerCase().includes(q) ||
      op.registrationNo.toLowerCase().includes(q) ||
      op.ntcPermitNo.toLowerCase().includes(q)
    );
  });

  const approvedCount = operators.filter((o) => o.approvalStatus === "APPROVED" && o.active).length;
  const totalFleetBuses = operators.reduce((sum, o) => sum + o.busCount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Bus Management Users"
          value={operators.length}
          helper="Provisioned for bus.busbox.lk"
          icon={<Building2 className="h-5 w-5" />}
        />
        <KpiCard
          label="Approved Operators"
          value={approvedCount}
          helper="Active NTC-permitted companies"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <KpiCard
          label="Total Partner Buses"
          value={totalFleetBuses}
          helper="Registered under operator accounts"
          icon={<Bus className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, manager, email, BR or NTC..."
              className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={onOpenAddBusOperator}>
            Add Bus Management User
          </Button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <th className="py-3 pr-4">Company &amp; Operator</th>
                <th className="py-3 pr-4">Login Email &amp; OTP Phone</th>
                <th className="py-3 pr-4">NIC, BR &amp; NTC Permit</th>
                <th className="py-3 pr-4">Fleet</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#6B7280]">
                    No Bus Management users provisioned yet. Click <strong>Add Bus Management User</strong> to create a login email &amp; password for <code>bus.busbox.lk</code>.
                  </td>
                </tr>
              ) : (
                filtered.map((op) => (
                  <tr key={op.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 pr-4">
                      <div className="font-bold text-[#111827]">{op.companyName}</div>
                      <div className="text-xs text-[#6B7280]">Manager: {op.managerName}</div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs">
                      <div className="font-semibold text-[#111827]">{op.email}</div>
                      <div className="text-[#6B7280]">{op.phone}</div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#374151]">
                      <div className="font-semibold text-[#111827]">NIC: {op.nicNumber}</div>
                      <div className="text-[#6B7280]">
                        {op.registrationNo} · {op.ntcPermitNo}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs font-bold text-[#111827]">
                      {op.busCount} bus{op.busCount === 1 ? "" : "es"}
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusBadge
                        label={op.approvalStatus}
                        tone={
                          op.approvalStatus === "APPROVED"
                            ? "green"
                            : op.approvalStatus === "SUSPENDED"
                              ? "red"
                              : "amber"
                        }
                      />
                    </td>
                    <td className="py-3.5 text-right">
                      {op.approvalStatus === "APPROVED" ? (
                        <Button
                          variant="secondary"
                          className="px-3 py-1.5 text-xs"
                          onClick={() => onUpdateApproval(op.id, "SUSPENDED")}
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          className="px-3 py-1.5 text-xs"
                          onClick={() => onUpdateApproval(op.id, "APPROVED")}
                        >
                          Approve
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
