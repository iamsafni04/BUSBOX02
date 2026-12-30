// Lists parcels received from customer drop-offs or conductor handovers.
import { useEffect, useState } from "react";
import { Building2, Bus, Search } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";
import { BookingLookupCard } from "../components/BookingLookupCard";

// Pick a badge color that matches the parcel status.
function badgeStyle(status: string) {
  if (status === "Confirmed" || status === "Ready" || status === "AT_ORIGIN_HUB" || status === "DELIVERED") {
    return "bg-[#ECFDF5] text-[#059669]";
  }
  if (status === "In Transit (Conductor)" || status === "IN_TRANSIT" || status === "PICKED_UP_ROADSIDE") {
    return "bg-[#EFF6FF] text-[#2563EB]";
  }
  return "bg-[#FEF3C7] text-[#D97706]";
}

// Shows incoming parcels and the booking lookup for this list.
export function ReceivedParcelsPage({
  mode = "conductor",
  hubName,
  hubId,
  onViewDetails,
}: {
  mode?: "customer" | "conductor";
  hubName?: string;
  hubId?: string;
  onViewDetails?: (parcelId: string) => void;
}) {
  // Keep the selected list, search text, parcel rows, and request states.
  const [subTab, setSubTab] = useState<"hub" | "conductor">("hub");
  const [listCounts, setListCounts] = useState({ hub: 0, conductor: 0 });
  const [countsError, setCountsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hubApi
      .getListCounts("conductor")
      .then((counts) => {
        if (active) {
          setCountsError(null);
          setListCounts(counts);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCountsError(error instanceof Error ? error.message : "Unable to load parcel counts.");
        }
      });
    return () => {
      active = false;
    };
  }, []);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<ParcelRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setRows([]);
    hubApi
      .getReceivedParcels(mode, subTab, hubName)
      .then((data) => {
        if (active) {
          setRows(data);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setRows([]);
          setLoadError(error instanceof Error ? error.message : "Unable to load received parcels.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, subTab, hubName]);

  const filtered = rows.filter(
    (r) =>
      r.id.toLowerCase().includes(query.toLowerCase()) ||
      r.sender.toLowerCase().includes(query.toLowerCase()) ||
      r.bus.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <BookingLookupCard
        hubId={hubId}
        mode={mode === "customer" ? "intake" : "lookup-only"}
      />
      <div className="rounded-2xl border border-[#E5E7EB] bg-white">
        {mode === "conductor" && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3F4F6] p-1">
              <button
                type="button"
                onClick={() => setSubTab("hub")}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] transition ${
                  subTab === "hub"
                    ? "border border-[#FEE2E2] bg-white font-bold text-[#DC2626]"
                    : "font-semibold text-[#4B5563]"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Hub List</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${subTab === "hub" ? "bg-[#FEE2E2] text-[#DC2626]" : "bg-[#E5E7EB] text-[#6B7280]"}`}>
                  {listCounts.hub}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab("conductor")}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] transition ${
                  subTab === "conductor"
                    ? "border border-[#FEE2E2] bg-white font-bold text-[#DC2626]"
                    : "font-semibold text-[#4B5563]"
                }`}
              >
                <Bus className="h-3.5 w-3.5" />
                <span>Conductor List</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${subTab === "conductor" ? "bg-[#FEE2E2] text-[#DC2626]" : "bg-[#E5E7EB] text-[#6B7280]"}`}>
                  {listCounts.conductor}
                </span>
              </button>
            </div>
            {countsError && (
              <span className="text-xs font-medium text-[#6B7280]">
                Parcel counts unavailable
              </span>
            )}
          </div>
        )}

        <div className="px-6 pt-5">
          <h2 className="text-lg font-bold text-[#111827]">
            {mode === "customer"
              ? "Received from Customer"
              : subTab === "hub"
              ? "Hub List — Conductor-confirmed arrivals"
              : "Conductor List — In transit to hub"}
          </h2>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 px-6 py-4">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Parcel reference, sender or bus number"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <select className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#4B5563]">
            <option>All statuses</option>
          </select>
          <select className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#4B5563]">
            <option>Any date</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-y border-[#F3F4F6] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="px-6 py-3">PARCEL ID</th>
                <th className="px-4 py-3">SENDER</th>
                <th className="px-4 py-3">RECEIVER</th>
                <th className="px-4 py-3">ORIGIN</th>
                <th className="px-4 py-3">DESTINATION</th>
                <th className="px-4 py-3">BUS</th>
                <th className="px-4 py-3">HANDOVER</th>
                <th className="px-4 py-3">RECEIVED</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-6 py-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {loadError ? (
                <tr>
                  <td role="alert" colSpan={10} className="px-6 py-6 text-center text-sm text-[#B91C1C]">
                    {loadError}
                  </td>
                </tr>
              ) : isLoading ? (
                <tr>
                  <td colSpan={10} className="px-6 py-6 text-center text-sm text-[#6B7280]">
                    Loading received parcels...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-6 text-center text-sm text-[#6B7280]">
                    No parcels match this view.
                  </td>
                </tr>
              ) : filtered.map((row) => (
                <tr key={row.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-6 py-3.5 font-bold text-[#111827]">{row.id}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.sender}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.receiver}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.origin}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.destination}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.bus}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeStyle(row.handoverStatus)}`}>
                      {row.handoverStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#6B7280]">{row.timestamp}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeStyle(row.parcelStatus)}`}>
                      {row.parcelStatus}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onViewDetails && onViewDetails(row.id)}
                      className="rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#F3F4F6] px-6 py-3 text-xs text-[#6B7280]">
          {loadError
            ? "Parcel list unavailable"
            : isLoading
              ? "Loading..."
              : `${filtered.length} ${filtered.length === 1 ? "parcel" : "parcels"}`}
        </div>
      </div>
    </div>
  );
}
