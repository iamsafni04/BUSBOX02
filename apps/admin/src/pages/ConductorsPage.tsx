// Admin Conductors Management screen for provisioning conductor.busbox.lk logins and monitoring NTC licenses.
import { useState } from "react";
import { Plus, Search, ShieldCheck, UserCheck, Wallet } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminUserRole, ConductorRevenueRow } from "../services/adminData";

interface ConductorsPageProps {
  conductors: AdminUserRole[];
  conductorRevenue: ConductorRevenueRow[];
  onOpenAddConductor: () => void;
  onToggleConductorStatus: (userId: string) => void;
}

/**
 * Displays all Admin-provisioned Conductors with NTC license credentials, login emails, and suspend/restore controls.
 */
export function ConductorsPage({
  conductors,
  conductorRevenue,
  onOpenAddConductor,
  onToggleConductorStatus,
}: ConductorsPageProps) {
  const [search, setSearch] = useState("");

  const filtered = conductors.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.nicNumber.toLowerCase().includes(q) ||
      (c.govCredential || "").toLowerCase().includes(q)
    );
  });

  const activeCount = conductors.filter((c) => c.status === "Active").length;
  const totalCommission = conductorRevenue.reduce((sum, r) => sum + r.commissionLkr, 0);
  const revMap = new Map(conductorRevenue.map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Registered Conductors"
          value={conductors.length}
          helper="Provisioned for conductor.busbox.lk"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <KpiCard
          label="Active Conductors"
          value={activeCount}
          helper="Verified NTC licensed staff"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <KpiCard
          label="Total Commissions Earned"
          value={`LKR ${totalCommission.toLocaleString()}`}
          helper="Calculated from verified handling events"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, NIC or NTC license..."
              className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={onOpenAddConductor}>
            Add Conductor
          </Button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <th className="py-3 pr-4">Conductor &amp; Login Email</th>
                <th className="py-3 pr-4">NIC &amp; NTC License</th>
                <th className="py-3 pr-4">Assigned Bus / Route</th>
                <th className="py-3 pr-4">Commission</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#6B7280]">
                    No Conductors provisioned yet. Click <strong>Add Conductor</strong> to create a login email &amp; password for <code>conductor.busbox.lk</code>.
                  </td>
                </tr>
              ) : (
                filtered.map((cond) => {
                  const rev = revMap.get(cond.id);
                  return (
                    <tr key={cond.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-[#111827]">{cond.name}</div>
                        <div className="text-xs text-[#6B7280]">
                          {cond.email} · {cond.phone}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#374151]">
                        <div className="font-semibold text-[#111827]">NIC: {cond.nicNumber}</div>
                        <div className="text-[#6B7280]">{cond.govCredential || "NTC license on file"}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        <div className="font-bold text-[#DC2626]">{rev?.busPlate || "Unassigned"}</div>
                        <div className="text-[#6B7280]">{rev?.routeName || "Awaiting trip assignment"}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-bold text-emerald-700">
                        LKR {(rev?.commissionLkr ?? 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge label={cond.status} tone={cond.status === "Active" ? "green" : "red"} />
                      </td>
                      <td className="py-3.5 text-right">
                        <Button
                          variant={cond.status === "Active" ? "secondary" : "outline"}
                          className="px-3 py-1.5 text-xs"
                          onClick={() => onToggleConductorStatus(cond.id)}
                        >
                          {cond.status === "Active" ? "Suspend" : "Restore"}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
