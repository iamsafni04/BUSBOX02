//  Shipment History
import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Search } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";

type Props = {
  onCustomerCareClick?: () => void;
};

type HistoryRow = {
  bookingId: string;
  receiver: string;
  route: string;
  latestActivity: string;
  status: "In Transit" | "QR Labeled" | "Delivered" | "At Hub";
  actionLabel: string;
  actionPath: string;
};

// Sample past shipments, newest first.
const historyRows: HistoryRow[] = [
  {
    bookingId: "BB-2026-8412",
    receiver: "S. Piraveen (Jaffna)",
    route: "Moratuwa → Jaffna",
    latestActivity: "Parcel in transit",
    status: "In Transit",
    actionLabel: "Track Live",
    actionPath: "/live-tracking",
  },
  {
    bookingId: "BB-2026-8411",
    receiver: "Kandy Meds Ltd",
    route: "Colombo → Kandy",
    latestActivity: "QR label ready at Colombo Hub",
    status: "QR Labeled",
    actionLabel: "View Details",
    actionPath: "/my-parcels",
  },
  {
    bookingId: "BB-2026-8410",
    receiver: "Lanka Textiles",
    route: "Galle → Colombo",
    latestActivity: "Roadside handover verified",
    status: "Delivered",
    actionLabel: "Receipt",
    actionPath: "/booking-confirmation",
  },
  {
    bookingId: "BB-2026-8409",
    receiver: "East Hardware",
    route: "Colombo → Batticaloa",
    latestActivity: "Parcel in transit",
    status: "In Transit",
    actionLabel: "Track Live",
    actionPath: "/live-tracking",
  },
  {
    bookingId: "BB-2026-8408",
    receiver: "South Optics",
    route: "Negombo → Matara",
    latestActivity: "Arrived at Matara Southern Hub",
    status: "At Hub",
    actionLabel: "View Hub",
    actionPath: "/live-tracking",
  },
];

const tabs = ["All activity", "Delivered", "In transit", "At hub"];

//show pill colors matching each shipment status.
function getStatusBadge(status: HistoryRow["status"]) {
  if (status === "In Transit") return "bg-[#FEF2F2] text-[#DC2626]";
  if (status === "Delivered") return "bg-emerald-50 text-emerald-700";
  return "bg-amber-50 text-amber-700";
}

// Shows the Shipment History page with search and filter tabs. 
export function HistoryPage({ onCustomerCareClick }: Props) {
  const [selectedTab, setSelectedTab] = useState("All activity");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("all");

  // Filter the table by search text and selected status tab.
  const visibleRows = historyRows.filter((row) => {
    const matchesSearch = row.bookingId.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (selectedTab === "Delivered") return row.status === "Delivered";
    if (selectedTab === "In transit") return row.status === "In Transit";
    if (selectedTab === "At hub") return row.status === "At Hub" || row.status === "QR Labeled";
    return true;
  });

  return (
    <CustomerPortalShell
      title="History"
      showCustomerBadge
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">

        {/* Page heading and subtitle */}
        <div>
          <h2 className="text-2xl font-extrabold text-[#111827]">Shipment history</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review recent shipment activity and find past booking details.
          </p>
        </div>

        {/* Main Shipment activity card */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#111827]">Shipment activity</h3>
              <p className="text-xs text-[#6B7280]">Most recent activity first</p>
            </div>

            {/* search bar and date filter*/}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 focus-within:border-[#DC2626]">
                <Search className="h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search booking ID"
                  className="w-40 bg-transparent text-xs text-[#111827] placeholder-[#9CA3AF] outline-none"
                />
              </div>

              <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs text-[#4B5563]">
                <Calendar className="h-4 w-4 text-[#6B7280]" />
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="cursor-pointer bg-transparent outline-none"
                >
                  <option value="all">Date range</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </div>
            </div>
          </div>

          {/* Status filter buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = selectedTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedTab(tab)}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#DC2626] font-semibold text-white"
                      : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] hover:bg-gray-100"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Shipment activity table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F9FAFB] text-[11px] font-bold text-[#9CA3AF] uppercase">
                  <th className="px-3.5 py-2.5">Booking ID</th>
                  <th className="px-3.5 py-2.5">Receiver</th>
                  <th className="px-3.5 py-2.5">Route</th>
                  <th className="px-3.5 py-2.5">Latest Activity</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {visibleRows.map((row) => (
                  <tr key={row.bookingId} className="hover:bg-[#F9FAFB]">
                    <td className="px-3.5 py-4 font-bold text-[#111827]">{row.bookingId}</td>
                    <td className="px-3.5 py-4 text-[#6B7280]">{row.receiver}</td>
                    <td className="px-3.5 py-4 font-semibold text-[#111827]">{row.route}</td>
                    <td className="px-3.5 py-4 text-[#6B7280]">{row.latestActivity}</td>
                    <td className="px-3.5 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusBadge(row.status)}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-4">
                      <Link
                        to={row.actionPath}
                        className="font-bold text-[#DC2626] hover:underline"
                      >
                        {row.actionLabel}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {visibleRows.length === 0 && (
              <p className="py-8 text-center text-sm text-[#6B7280]">
                No matching shipment history found.
              </p>
            )}
          </div>

          <p className="mt-4 text-xs text-[#6B7280]">
            Showing {visibleRows.length} recent bookings
          </p>
        </div>
      </div>
    </CustomerPortalShell>
  );
}