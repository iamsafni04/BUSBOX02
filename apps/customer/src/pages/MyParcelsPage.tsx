// My Parcels page: summary cards and parcel list table fetched from parcelService.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Filter } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import { getMyParcels, type CustomerParcel } from "../services/parcelService";
import parcelKpiImg from "../assets/portal/illustration-parcel-box.svg";
import hubKpiImg from "../assets/portal/illustration-hub.svg";
import trackingKpiImg from "../assets/portal/illustration-tracking.svg";
import historyKpiImg from "../assets/portal/illustration-history.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Picks badge colors based on the parcel status.
function getStatusBadge(label: string) {
  if (label === "In Transit") return "bg-[#FEF2F2] text-[#DC2626]";
  if (label === "QR Labeled" || label === "At Hub" || label === "Booked") {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-emerald-50 text-emerald-700";
}

// Shows the My Parcels page with live status filter buttons and the parcels table.
export function MyParcelsPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("ALL");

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

  // Compute live KPI and filter counts from fetched parcels.
  const bookedCount = parcels.filter((p) => p.statusLabel === "Booked").length;
  const qrCount = parcels.filter((p) => p.statusLabel === "QR Labeled").length;
  const inTransitCount = parcels.filter((p) => p.statusLabel === "In Transit").length;
  const atHubCount = parcels.filter((p) => p.statusLabel === "At Hub").length;
  const deliveredCount = parcels.filter((p) => p.statusLabel === "Delivered").length;

  const kpiCards = [
    { label: "Total Bookings", value: String(parcels.length), img: parcelKpiImg },
    { label: "Awaiting QR Label", value: String(bookedCount), img: hubKpiImg },
    { label: "In Transit", value: String(inTransitCount), img: trackingKpiImg },
    { label: "Delivered", value: String(deliveredCount), img: historyKpiImg },
  ];

  const filterTabs = [
    { id: "ALL", label: `All Parcels (${parcels.length})` },
    { id: "Booked", label: `Booked (${bookedCount})` },
    { id: "QR Labeled", label: `QR Labeled (${qrCount})` },
    { id: "In Transit", label: `In Transit (${inTransitCount})` },
    { id: "At Hub", label: `At Hub (${atHubCount})` },
    { id: "Delivered", label: `Delivered (${deliveredCount})` },
  ];

  // Show all parcels, or only parcels matching the selected tab.
  const filteredShipments =
    selectedTab === "ALL"
      ? parcels
      : parcels.filter((s) => s.statusLabel === selectedTab);

  return (
    <CustomerPortalShell
      title="My Parcels & Shipments"
      showCustomerBadge
      onCustomerCareClick={onCustomerCareClick}
    >
      {/* Top 4 summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white p-5"
          >
            <div>
              <p className="text-xs font-medium text-[#6B7280]">{card.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-[#111827]">
                {loading ? "–" : card.value}
              </p>
            </div>
            <img src={card.img} alt="" className="h-15 w-20 shrink-0 object-contain" />
          </div>
        ))}
      </div>

      {/* Main parcel table card */}
      <div className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">My Shipment Ledger</h2>
          <button
            type="button"
            onClick={() => setSelectedTab("ALL")}
            title="Reset filters"
            className="flex h-10 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
          >
            <Filter className="h-4 w-4" />
          </button>
        </div>

        {/* Filter tabs and total count */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const active = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTab(tab.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#DC2626] font-semibold text-white"
                      : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] hover:bg-gray-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-[#9CA3AF]">
            Showing {filteredShipments.length} entries
          </span>
        </div>

        {/* Table of parcels */}
        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <p className="py-10 text-center text-sm text-[#6B7280]">Loading parcels...</p>
          ) : (
            <>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F9FAFB] text-[11px] font-bold text-[#9CA3AF] uppercase">
                    <th className="px-3.5 py-2.5">Booking ID</th>
                    <th className="px-3.5 py-2.5">Receiver</th>
                    <th className="px-3.5 py-2.5">Multi-Hop Route</th>
                    <th className="px-3.5 py-2.5">Current Bus / Hub</th>
                    <th className="px-3.5 py-2.5">OTP / Fee</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {filteredShipments.map((item) => (
                    <tr key={item.bookingId} className="hover:bg-[#F9FAFB]">
                      <td className="px-3.5 py-4 font-bold text-[#111827]">
                        {item.bookingId}
                      </td>
                      <td className="px-3.5 py-4 text-[#6B7280]">{item.receiverName}</td>
                      <td className="px-3.5 py-4 font-semibold text-[#111827]">
                        {item.route}
                      </td>
                      <td className="px-3.5 py-4 text-[#6B7280]">{item.currentBusOrHub}</td>
                      <td className="px-3.5 py-4 font-semibold text-[#111827]">
                        OTP {item.otpCode} • LKR {item.feeLkr.toLocaleString()}
                      </td>
                      <td className="px-3.5 py-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusBadge(item.statusLabel)}`}
                        >
                          {item.statusLabel}
                        </span>
                      </td>
                      <td className="px-3.5 py-4">
                        <Link
                          to={
                            item.actionLabel === "Receipt"
                              ? `/booking-confirmation?id=${encodeURIComponent(item.bookingId)}`
                              : `/live-tracking?id=${encodeURIComponent(item.bookingId)}`
                          }
                          className="font-bold text-[#DC2626] hover:underline"
                        >
                          {item.actionLabel}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredShipments.length === 0 && (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-[#111827]">No parcels found</p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    {parcels.length === 0
                      ? "You haven't created any bookings yet."
                      : "No parcels match this filter yet."}
                  </p>
                  {parcels.length === 0 && (
                    <Link
                      to="/new-booking"
                      className="mt-4 inline-flex h-9 items-center rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                    >
                      + Book Parcel
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </CustomerPortalShell>
  );
}
