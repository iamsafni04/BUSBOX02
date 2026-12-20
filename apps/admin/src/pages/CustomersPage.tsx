// Customers & Ban Moderation screen matching Figma 05 — Admin Customers & Ban.
import { useState } from "react";
import { Ban, CheckCircle2, Search, Users } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminCustomer } from "../services/adminData";

interface CustomersPageProps {
  customers: AdminCustomer[];
  onToggleBan: (customerId: string) => void;
}

/**
 * Allows administrators to monitor B2B/individual senders, review COD balances, and ban or unban accounts.
 */
export function CustomersPage({ customers, onToggleBan }: CustomersPageProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Active" | "Banned">("All");

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search);
    const matchesStatus = filter === "All" || c.status === filter;
    return matchesSearch && matchesStatus;
  });

  const bannedCount = customers.filter((c) => c.status === "Banned").length;
  const totalCod = customers.reduce((sum, c) => sum + c.codBalanceLkr, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Registered Customers" value={customers.length} helper="Corporate & individual senders" icon={<Users className="h-5 w-5" />} />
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
              placeholder="Search customer, city or phone..."
              className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>

          <div className="flex gap-2">
            {(["All", "Active", "Banned"] as const).map((tab) => (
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
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Type</th>
                <th className="py-3 pr-4">City &amp; Phone</th>
                <th className="py-3 pr-4">Bookings</th>
                <th className="py-3 pr-4">COD Payable</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((customer) => (
                <tr key={customer.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 pr-4">
                    <div className="font-bold text-[#111827]">{customer.name}</div>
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
                  <td className="py-3.5 pr-4 font-semibold text-[#111827]">{customer.totalBookings}</td>
                  <td className="py-3.5 pr-4 font-bold text-[#111827]">
                    LKR {customer.codBalanceLkr.toLocaleString()}
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge label={customer.status} tone={customer.status === "Active" ? "green" : "red"} />
                  </td>
                  <td className="py-3.5 text-right">
                    <Button
                      variant={customer.status === "Active" ? "secondary" : "outline"}
                      onClick={() => onToggleBan(customer.id)}
                      className="px-3 py-1.5 text-xs"
                    >
                      {customer.status === "Active" ? "Ban Customer" : "Unban Account"}
                    </Button>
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
