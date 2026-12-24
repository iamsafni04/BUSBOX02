// Shipment History page (fetches real shipment activity from parcelService).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Search } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import {
  getMyParcels,
  type CustomerParcel,
  type CustomerParcelStatusLabel,
} from "../services/parcelService";

type Props = {
  onCustomerCareClick?: () => void;
};

const tabs = ["All activity", "Delivered", "In transit", "At hub"];

// Picks pill colors matching each shipment status.
function getStatusBadge(status: CustomerParcelStatusLabel) {
  if (status === "In Transit") return "bg-[#FEF2F2] text-[#DC2626]";
  if (status === "Delivered") return "bg-emerald-50 text-emerald-700";
  return "bg-amber-50 text-amber-700";
}

// Shows the Shipment History page with search, date filter, and status filter tabs.
export function HistoryPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("All activity");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("all");

  // Fetch customer parcels asynchronously on load.
  useEffect(() => {
    if (!customer) return;
    let active = true;
    setLoading(true);
    getMyParcels(customer.id)
      .then((data) => {
        if (active) setParcels(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  // Filter rows by search text, date range, and active status tab.
  const visibleRows = parcels.filter((row) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      row.bookingId.toLowerCase().includes(q) ||
      row.route.toLowerCase().includes(q) ||
      row.receiverName.toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (dateRange !== "all") {
      const days = dateRange === "7d" ? 7 : 30;
      const ageMs = Date.now() - new Date(row.createdAt).getTime();
      if (ageMs > days * 24 * 60 * 60 * 1000) return false;
    }

    if (selectedTab === "Delivered") return row.statusLabel === "Delivered";
    if (selectedTab === "In transit") return row.statusLabel === "In Transit";
    if (selectedTab === "At hub") {
      return (
        row.statusLabel === "At Hub" ||
        row.statusLabel === "QR Labeled" ||
        row.statusLabel === "Booked"
      );
    }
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

            {/* Search bar and date filter */}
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
            {loading ? (
              <p className="py-10 text-center text-sm text-[#6B7280]">
                Loading shipment history...
              </p>
            ) : (
              <>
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
                        <td className="px-3.5 py-4 font-bold text-[#111827]">
                          {row.bookingId}
                        </td>
                        <td className="px-3.5 py-4 text-[#6B7280]">{row.receiverName}</td>
                        <td className="px-3.5 py-4 font-semibold text-[#111827]">
                          {row.route}
                        </td>
                        <td className="px-3.5 py-4 text-[#6B7280]">
                          {row.currentBusOrHub}
                        </td>
                        <td className="px-3.5 py-4">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusBadge(row.statusLabel)}`}
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="px-3.5 py-4">
                          <Link
                            to={
                              row.actionLabel === "Receipt"
                                ? `/booking-confirmation?id=${encodeURIComponent(row.bookingId)}`
                                : `/live-tracking?id=${encodeURIComponent(row.bookingId)}`
                            }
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
              </>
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
