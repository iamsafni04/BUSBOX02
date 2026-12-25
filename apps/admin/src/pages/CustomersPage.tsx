// Customers, KYC Verification Review & Ban Moderation screen matching Figma 05 — Admin Customers & Ban.
import { useState } from "react";
import { Ban, CheckCircle2, Search, ShieldAlert, Users } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminCustomer } from "../services/adminData";

interface CustomersPageProps {
  customers: AdminCustomer[];
  onVerifyCustomer: (customerId: string, status: "Verified" | "Rejected") => void;
  onToggleBan: (customerId: string) => void;
}

/**
 * Allows administrators to review newly registered customers (NIC/BR KYC), approve/reject them, and ban or unban accounts.
 */
export function CustomersPage({
  customers,
  onVerifyCustomer,
  onToggleBan,
}: CustomersPageProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Unverified" | "Verified" | "Banned">("All");

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.nicOrBr.toLowerCase().includes(q) ||
      c.phone.includes(search);
    const matchesStatus =
      filter === "All" ||
      (filter === "Unverified" && c.verificationStatus === "Unverified") ||
      (filter === "Verified" && c.verificationStatus === "Verified") ||
      (filter === "Banned" && c.status === "Banned");
    return matchesSearch && matchesStatus;
  });

  const pendingReviewCount = customers.filter((c) => c.verificationStatus === "Unverified").length;
  const bannedCount = customers.filter((c) => c.status === "Banned").length;
  const totalCod = customers.reduce((sum, c) => sum + c.codBalanceLkr, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Registered Customers" value={customers.length} helper="Corporate & individual senders" icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Pending KYC Review" value={pendingReviewCount} helper="Shown as Unverified in Customer topbar" icon={<ShieldAlert className="h-5 w-5" />} />
        <KpiCard label="Banned Accounts" value={bannedCount} helper="Blocked from creating bookings" icon={<Ban className="h-5 w-5" />} />
        <KpiCard label="Pending COD Payouts" value={`LKR ${totalCod.toLocaleString()}`} helper="Payable to verified senders" icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, NIC/BR, city or phone..."
              className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(["All", "Unverified", "Verified", "Banned"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  filter === tab
                    ? "bg-[#DC2626] text-white"
                    : "bg-[#F8FAFC] text-[#4B5563] hover:bg-gray-100"
                }`}
              >
                {tab === "Unverified" ? `Pending Review (${pendingReviewCount})` : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <th className="py-3 pr-4">Customer &amp; NIC / BR</th>
                <th className="py-3 pr-4">Type</th>
                <th className="py-3 pr-4">City &amp; Phone</th>
                <th className="py-3 pr-4">KYC Verification</th>
                <th className="py-3 pr-4">Account</th>
                <th className="py-3 text-right">Admin Review &amp; Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((customer) => (
                <tr key={customer.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 pr-4">
                    <div className="font-bold text-[#111827]">{customer.name}</div>
                    <div className="mt-0.5 text-xs font-medium text-[#6B7280]">{customer.nicOrBr}</div>
                    {customer.banReason && customer.status === "Banned" ? (
                      <div className="mt-0.5 text-xs text-[#DC2626]">Reason: {customer.banReason}</div>
                    ) : null}
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge label={customer.accountType} tone={customer.accountType === "Corporate" ? "blue" : "gray"} />
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#4B5563]">
                    <div className="font-semibold text-[#111827]">{customer.city}</div>
                    <div>{customer.phone}</div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge
                      label={customer.verificationStatus}
                      tone={
                        customer.verificationStatus === "Verified"
                          ? "green"
                          : customer.verificationStatus === "Rejected"
                            ? "red"
                            : "amber"
                      }
                    />
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge label={customer.status} tone={customer.status === "Active" ? "green" : "red"} />
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {customer.verificationStatus !== "Verified" ? (
                        <Button
                          variant="primary"
                          onClick={() => onVerifyCustomer(customer.id, "Verified")}
                          className="px-2.5 py-1.5 text-xs"
                        >
                          Approve KYC
                        </Button>
                      ) : null}
                      {customer.verificationStatus === "Unverified" ? (
                        <Button
                          variant="outline"
                          onClick={() => onVerifyCustomer(customer.id, "Rejected")}
                          className="px-2.5 py-1.5 text-xs"
                        >
                          Reject
                        </Button>
                      ) : null}
                      <Button
                        variant={customer.status === "Active" ? "secondary" : "outline"}
                        onClick={() => onToggleBan(customer.id)}
                        className="px-2.5 py-1.5 text-xs"
                      >
                        {customer.status === "Active" ? "Ban" : "Unban"}
                      </Button>
                    </div>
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
