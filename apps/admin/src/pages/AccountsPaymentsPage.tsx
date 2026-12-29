// Accounts & Payments screen matching Figma 09 — Conductor Revenue, Conductor Payouts & COD Customer Settlements.
import { useState } from "react";
import { Banknote, CheckCircle2, CreditCard, Wallet } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import type { AdminPayout, ConductorRevenueRow } from "../services/adminData";

interface AccountsPaymentsPageProps {
  conductorRevenue: ConductorRevenueRow[];
  payouts: AdminPayout[];
  onProcessPayout: (payoutId: string) => void;
}

/**
 * Manages conductor revenue monitoring, conductor commission payouts, and COD settlements to B2B customers.
 */
export function AccountsPaymentsPage({
  conductorRevenue,
  payouts,
  onProcessPayout,
}: AccountsPaymentsPageProps) {
  const [tab, setTab] = useState<"revenue" | "conductor" | "cod">("revenue");

  const pendingConductor = payouts
    .filter((p) => p.category === "Conductor Payout" && p.status === "Pending")
    .reduce((s, p) => s + p.amountLkr, 0);
  const pendingCod = payouts
    .filter((p) => p.category === "COD Customer Payout" && p.status === "Pending")
    .reduce((s, p) => s + p.amountLkr, 0);
  const totalConductorCommission = conductorRevenue.reduce((s, r) => s + r.commissionLkr, 0);

  const visiblePayouts = payouts.filter((p) =>
    tab === "conductor" ? p.category === "Conductor Payout" : p.category === "COD Customer Payout"
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Conductor Revenue Earned"
          value={`LKR ${totalConductorCommission.toLocaleString()}`}
          helper="Current weekly settlement cycle"
          icon={<Wallet className="h-5 w-5" />}
        />
        <KpiCard
          label="Pending Conductor Payouts"
          value={`LKR ${pendingConductor.toLocaleString()}`}
          helper="Ready to disburse to conductors"
          icon={<Banknote className="h-5 w-5" />}
        />
        <KpiCard
          label="Pending COD Customer Payouts"
          value={`LKR ${pendingCod.toLocaleString()}`}
          helper="Collected COD due to senders"
          icon={<CreditCard className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("revenue")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "revenue" ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
            }`}
          >
            Conductor Revenue
          </button>
          <button
            type="button"
            onClick={() => setTab("conductor")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "conductor" ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
            }`}
          >
            Pay Conductors
          </button>
          <button
            type="button"
            onClick={() => setTab("cod")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "cod" ? "bg-[#DC2626] text-white" : "bg-[#F8FAFC] text-[#4B5563]"
            }`}
          >
            COD Customer Payouts
          </button>
        </div>

        {tab === "revenue" ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                  <th className="py-3 pr-4">Conductor</th>
                  <th className="py-3 pr-4">Bus &amp; Route</th>
                  <th className="py-3 pr-4">Completed Trips</th>
                  <th className="py-3 pr-4">Parcels Handled</th>
                  <th className="py-3 pr-4">Commission Earned</th>
                  <th className="py-3">COD Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {conductorRevenue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-xs text-[#6B7280]">
                      No conductor accounts or commission records yet. Provision a conductor under Users &amp; Roles.
                    </td>
                  </tr>
                ) : (
                  conductorRevenue.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 pr-4 font-bold text-[#111827]">{row.conductorName}</td>
                      <td className="py-3.5 pr-4 text-xs">
                        <div className="font-bold text-[#DC2626]">{row.busPlate}</div>
                        <div className="text-[#4B5563]">{row.routeName}</div>
                      </td>
                      <td className="py-3.5 pr-4 font-semibold">{row.completedTrips}</td>
                      <td className="py-3.5 pr-4 font-semibold">{row.parcelsHandled}</td>
                      <td className="py-3.5 pr-4 font-bold text-emerald-700">
                        LKR {row.commissionLkr.toLocaleString()}
                      </td>
                      <td className="py-3.5 font-bold text-[#111827]">
                        LKR {row.codCollectedLkr.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                  <th className="py-3 pr-4">Reference</th>
                  <th className="py-3 pr-4">Recipient</th>
                  <th className="py-3 pr-4">Parcels</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {visiblePayouts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-xs text-[#6B7280]">
                      No settlements recorded in this category yet.
                    </td>
                  </tr>
                ) : (
                  visiblePayouts.map((pay) => (
                    <tr key={pay.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 pr-4 font-bold text-[#111827]">
                        <div>{pay.reference}</div>
                        <div className="text-[11px] font-normal text-[#6B7280]">{pay.date}</div>
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#111827]">{pay.recipientName}</td>
                      <td className="py-3.5 pr-4 text-xs font-semibold text-[#4B5563]">{pay.parcelsCount} parcels</td>
                      <td className="py-3.5 pr-4 font-extrabold text-[#111827]">
                        LKR {pay.amountLkr.toLocaleString()}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge label={pay.status} tone={pay.status === "Paid" ? "green" : "amber"} />
                      </td>
                      <td className="py-3.5 text-right">
                        {pay.status === "Pending" ? (
                          <Button
                            variant="primary"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => onProcessPayout(pay.id)}
                          >
                            {tab === "conductor" ? "Pay Conductor" : "Release COD"}
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
