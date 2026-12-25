// Parcels Management screen matching Figma 08 — Admin Parcels Management across the full 6-stage lifecycle.
import { useState } from "react";
import { Package, Search } from "lucide-react";
import { StatusBadge } from "@busbox/ui";
import type { ParcelStatus } from "@busbox/database";
import type { AdminParcel } from "../services/adminData";

interface ParcelsPageProps {
  parcels: AdminParcel[];
}

// Human-friendly labels and badge tones for shared ParcelStatus values.
const STATUS_META: Record<ParcelStatus, { label: string; tone: "gray" | "blue" | "amber" | "red" | "green" }> = {
  BOOKED: { label: "Booked", tone: "gray" },
  PICKED_UP_ROADSIDE: { label: "Picked Up", tone: "blue" },
  AT_ORIGIN_HUB: { label: "Origin Hub", tone: "amber" },
  IN_TRANSIT: { label: "In Transit", tone: "red" },
  AT_TRANSFER_HUB: { label: "Transfer Hub", tone: "amber" },
  READY_FOR_COLLECTION: { label: "Ready", tone: "blue" },
  DELIVERED: { label: "Delivered", tone: "green" },
};

/**
 * Displays a searchable, filterable network-wide ledger of all BusBox parcels.
 */
export function ParcelsPage({ parcels }: ParcelsPageProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = parcels.filter((p) => {
    const q = search.toLowerCase();
    const matchesQuery =
      p.bookingNumber.toLowerCase().includes(q) ||
      p.senderName.toLowerCase().includes(q) ||
      p.receiverName.toLowerCase().includes(q) ||
      p.routeSummary.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Booking Number, sender, receiver, route..."
            className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] outline-none focus:border-[#DC2626]"
        >
          <option value="ALL">All Statuses ({parcels.length})</option>
          {(Object.keys(STATUS_META) as ParcelStatus[]).map((st) => (
            <option key={st} value={st}>
              {STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
              <th className="py-3 pr-4">Booking No.</th>
              <th className="py-3 pr-4">Sender → Receiver</th>
              <th className="py-3 pr-4">Corridor Route</th>
              <th className="py-3 pr-4">Current Location</th>
              <th className="py-3 pr-4">Weight / COD</th>
              <th className="py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((parcel) => {
              const meta = STATUS_META[parcel.status];
              return (
                <tr key={parcel.bookingNumber} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2 font-extrabold text-[#111827]">
                      <Package className="h-4 w-4 text-[#DC2626]" />
                      {parcel.bookingNumber}
                    </div>
                    <div className="text-[11px] text-[#6B7280]">{parcel.createdAt}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs">
                    <div className="font-bold text-[#111827]">{parcel.senderName}</div>
                    <div className="text-[#6B7280]">To: {parcel.receiverName}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-semibold text-[#374151]">{parcel.routeSummary}</td>
                  <td className="py-3.5 pr-4 text-xs text-[#4B5563]">{parcel.currentLocation}</td>
                  <td className="py-3.5 pr-4 text-xs">
                    <div className="font-semibold text-[#111827]">{parcel.weightKg} kg · LKR {parcel.fareLkr}</div>
                    <div className="text-[#6B7280]">
                      {parcel.codAmountLkr > 0 ? `COD: LKR ${parcel.codAmountLkr.toLocaleString()}` : "Prepaid"}
                    </div>
                  </td>
                  <td className="py-3.5">
                    <StatusBadge label={meta.label} tone={meta.tone} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
