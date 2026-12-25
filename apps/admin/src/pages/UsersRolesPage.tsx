// Users & Roles Governance screen matching Figma 06 — Admin Users & Roles (including Bus Management role creation).
import { Plus, ShieldCheck, Users } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminUserRole } from "../services/adminData";

interface UsersRolesPageProps {
  users: AdminUserRole[];
  onOpenCreateUser: () => void;
  onToggleUserStatus: (userId: string) => void;
}

/**
 * Manages staff accounts and RBAC portal access across Admin, Bus Management, Hub, and Support roles.
 */
export function UsersRolesPage({
  users,
  onOpenCreateUser,
  onToggleUserStatus,
}: UsersRolesPageProps) {
  const busManagers = users.filter((u) => u.role === "Bus Manager").length;
  const hubOperators = users.filter((u) => u.role === "Hub Operator").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Total Staff Accounts" value={users.length} helper="Role-based portal access" icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Bus Management Roles" value={busManagers} helper="bus.busbox.lk fleet access" icon={<ShieldCheck className="h-5 w-5" />} />
        <KpiCard label="Hub Operator Roles" value={hubOperators} helper="hub.busbox.lk QR dispatch" icon={<ShieldCheck className="h-5 w-5" />} />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Portal Staff &amp; Role Assignments</h2>
            <p className="text-xs text-[#6B7280]">
              Create Bus Management, Hub Operator, or Support Agent accounts with scoped permissions.
            </p>
          </div>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={onOpenCreateUser}>
            Create Role / User
          </Button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <th className="py-3 pr-4">Staff Member &amp; OTP Phone</th>
                <th className="py-3 pr-4">Portal Role</th>
                <th className="py-3 pr-4">NIC &amp; Gov License / BR</th>
                <th className="py-3 pr-4">Assigned Scope</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 pr-4">
                    <div className="font-bold text-[#111827]">{u.name}</div>
                    <div className="text-xs text-[#6B7280]">{u.email} · {u.phone}</div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge
                      label={u.role}
                      tone={u.role === "Super Admin" ? "red" : u.role === "Bus Manager" ? "blue" : "amber"}
                    />
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#374151]">
                    <div className="font-semibold text-[#111827]">NIC: {u.nicNumber}</div>
                    {u.govCredential ? <div className="text-[#6B7280]">{u.govCredential}</div> : null}
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-medium text-[#374151]">{u.assignedScope}</td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge label={u.status} tone={u.status === "Active" ? "green" : "red"} />
                  </td>
                  <td className="py-3.5 text-right">
                    {u.role === "Super Admin" ? (
                      <span className="text-xs font-semibold text-[#6B7280]">Protected</span>
                    ) : (
                      <Button
                        variant={u.status === "Active" ? "secondary" : "outline"}
                        onClick={() => onToggleUserStatus(u.id)}
                        className="px-3 py-1.5 text-xs"
                      >
                        {u.status === "Active" ? "Suspend" : "Restore"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
