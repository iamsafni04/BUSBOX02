import { useEffect, useState } from "react";
import { Building2, Bus, Search } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ReceivedParcel {
  id: string;
  sender: string;
  receiver: string;
  origin: string;
  destination: string;
  bus: string;
  handover: string;
  receivedAt: string;
  status: "Confirmed" | "Ready" | "Pending Check" | "Held at Hub" | "In Transit (Conductor)";
}

const CUSTOMER_PARCELS: ReceivedParcel[] = [
  { id: "BBX-90421", sender: "Kasun Perera", receiver: "Amal Fernando", origin: "CMB-01", destination: "KDY-01", bus: "CP-3310", handover: "Drop-off Verified", receivedAt: "16 Dec 2026, 09:15", status: "Ready" },
  { id: "BBX-90420", sender: "Nimali Silva", receiver: "Sahan Jayawardena", origin: "CMB-01", destination: "GAL-01", bus: "SP-5621", handover: "Drop-off Verified", receivedAt: "16 Dec 2026, 08:50", status: "Pending Check" },
];

const CONDUCTOR_HUB_LIST: ReceivedParcel[] = [
  { id: "BBX-90419", sender: "Imal Kumara", receiver: "Ruwani Tennakoon", origin: "Kurunegala", destination: "Matara", bus: "NB-4412", handover: "Confirmed", receivedAt: "15 Dec 2026, 15:25", status: "Pending Check" },
  { id: "BBX-90417", sender: "Dilan Rathnayake", receiver: "Sachi Madushani", origin: "Kandy", destination: "Negombo", bus: "NB-3826", handover: "Confirmed", receivedAt: "15 Dec 2026, 15:12", status: "Ready" },
  { id: "BBX-90412", sender: "Mihini Abeyratne", receiver: "Kavindu Lokuge", origin: "Galle", destination: "Ratnapura", bus: "NC-5178", handover: "Confirmed", receivedAt: "15 Dec 2026, 14:38", status: "Held at Hub" },
];

const CONDUCTOR_TRANSIT_LIST: ReceivedParcel[] = [
  { id: "BBX-90431", sender: "Tharindu Bandara", receiver: "Dilani Perera", origin: "Jaffna", destination: "CMB-01", bus: "WP-7731", handover: "In Transit (Conductor)", receivedAt: "16 Dec 2026, 10:05", status: "In Transit (Conductor)" },
  { id: "BBX-90430", sender: "Chamara Wijesinghe", receiver: "Nuwantha Silva", origin: "Galle", destination: "CMB-01", bus: "SP-8820", handover: "In Transit (Conductor)", receivedAt: "16 Dec 2026, 09:40", status: "In Transit (Conductor)" },
];

function badgeStyle(status: string) {
  if (status === "Confirmed" || status === "Ready") return "bg-[#ECFDF5] text-[#059669]";
  if (status === "In Transit (Conductor)") return "bg-[#EFF6FF] text-[#2563EB]";
  return "bg-[#FEF3C7] text-[#D97706]";
}

export function ReceivedParcelsPage({
  mode = "conductor",
  hubName,
  onViewDetails,
}: {
  mode?: "customer" | "conductor";
  hubName?: string;
  onViewDetails?: (parcelId: string) => void;
}) {
  const [subTab, setSubTab] = useState<"hub" | "conductor">("hub");
  const [listCounts, setListCounts] = useState({ hub: 0, conductor: 0 });

  useEffect(() => {
    let active = true;
    hubApi
      .getListCounts("conductor")
      .then((counts) => {
        if (active) setListCounts(counts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<ParcelRecord[]>([]);

  useEffect(() => {
    let active = true;
    hubApi
      .getReceivedParcels(mode, subTab, hubName)
      .then((data) => {
        if (active) setRows(data);
      })
      .catch(() => {
        if (active) setRows([]);
      });
    return () => {
      active = false;
    };
  }, [mode, subTab]);

  const filtered = rows.filter(
    (r) =>
      r.id.toLowerCase().includes(query.toLowerCase()) ||
      r.sender.toLowerCase().includes(query.toLowerCase()) ||
      r.bus.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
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
            <span className="text-xs font-medium text-[#6B7280]">Auto-updated via conductor QR</span>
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
              {filtered.map((row) => (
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
          {filtered.length} {filtered.length === 1 ? "parcel" : "parcels"}
        </div>
      </div>
    </div>
  );
}
