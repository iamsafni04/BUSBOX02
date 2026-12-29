// Customer Home Dashboard (fetches live parcel counts, recent shipments, and spotlight parcel).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LiveBusMarker } from "@busbox/ui";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import { getMyParcels, type CustomerParcel } from "../services/parcelService";
import busKpiImg from "../assets/portal/illustration-booking-bus.svg";
import trackingKpiImg from "../assets/portal/illustration-tracking.svg";
import hubKpiImg from "../assets/portal/illustration-hub.svg";
import historyKpiImg from "../assets/portal/illustration-history.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Picks badge colors matching each shipment status pill.
function getStatusStyle(label: string) {
  if (label === "In Transit") return "bg-[#FEF2F2] text-[#DC2626]";
  if (label === "At Hub" || label === "QR Labeled" || label === "Booked") {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-emerald-50 text-emerald-700";
}

// Shows the main Customer Overview dashboard inside CustomerPortalShell.
export function DashboardPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch the signed-in customer's parcels on load.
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

  // Compute live KPI counts directly from fetched parcels.
  const activeCount = parcels.filter((p) => p.status !== "DELIVERED").length;
  const inTransitCount = parcels.filter((p) => p.status === "IN_TRANSIT").length;
  const readyCount = parcels.filter((p) => p.status === "READY_FOR_COLLECTION").length;
  const deliveredCount = parcels.filter((p) => p.status === "DELIVERED").length;

  const kpiCards = [
    { label: "Active Shipments", value: String(activeCount), img: busKpiImg },
    { label: "In Transit Now", value: String(inTransitCount), img: trackingKpiImg },
    { label: "Ready for Collection", value: String(readyCount), img: hubKpiImg },
    { label: "Delivered This Month", value: String(deliveredCount), img: historyKpiImg },
  ];

  // Pick the most recent active parcel for the Live Bus Spotlight card.
  const spotlight =
    parcels.find((p) => p.status !== "DELIVERED") ?? parcels[0] ?? null;

  return (
    <CustomerPortalShell
      title="Dashboard Overview"
      subtitle={
        customer
          ? `${customer.companyName} • ${customer.roleLabel}`
          : "Customer Portal"
      }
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

      {/* Left: recent shipments table | Right: live bus card */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Left card: recent shipments table */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                My Active &amp; Recent Shipments
              </h2>
              <p className="text-xs text-[#6B7280]">Active shipments &amp; OTP</p>
            </div>
            <Link
              to="/my-parcels"
              className="text-xs font-semibold text-[#DC2626] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            {loading ? (
              <p className="py-10 text-center text-xs text-[#6B7280]">
                Loading shipments...
              </p>
            ) : parcels.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-[#111827]">No shipments yet</p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Book your first parcel to see live status and delivery OTPs here.
                </p>
                <Link
                  to="/new-booking"
                  className="mt-4 inline-flex h-9 items-center rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  + Book Parcel
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="rounded-lg bg-[#F9FAFB] text-[11px] font-bold text-[#9CA3AF] uppercase">
                    <th className="px-3.5 py-2.5">Booking ID</th>
                    <th className="px-3.5 py-2.5">Route</th>
                    <th className="px-3.5 py-2.5">Current Bus / Hub</th>
                    <th className="px-3.5 py-2.5">Collection</th>
                    <th className="px-3.5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {parcels.slice(0, 5).map((item) => (
                    <tr key={item.bookingId} className="hover:bg-[#F9FAFB]">
                      <td className="px-3.5 py-4 font-bold text-[#111827]">
                        <Link
                          to={`/booking-confirmation?id=${encodeURIComponent(item.bookingId)}`}
                          className="hover:text-[#DC2626] hover:underline"
                        >
                          {item.bookingId}
                        </Link>
                      </td>
                      <td className="px-3.5 py-4 font-semibold text-[#111827]">
                        {item.route}
                      </td>
                      <td className="px-3.5 py-4 text-[#6B7280]">
                        {item.currentBusOrHub}
                      </td>
                      <td className="px-3.5 py-4 text-[#6B7280]">
                        {item.collectionType}
                      </td>
                      <td className="px-3.5 py-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusStyle(item.statusLabel)}`}
                        >
                          {item.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right card: live bus tracking spotlight */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Live Bus Spotlight</h2>
            <p className="text-xs text-[#6B7280]">Your latest active parcel</p>

            {/* Shared directional top-down bus marker from @busbox/ui */}
            <div className="my-4 flex justify-center">
              <LiveBusMarker headingDeg={spotlight?.headingDeg ?? 90} size={44} />
            </div>

            {spotlight ? (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#111827]">
                    {spotlight.bookingId}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {spotlight.statusLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                  {spotlight.route}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6B7280]">
                  {spotlight.currentBusOrHub}
                </p>

                {/* Delivery OTP box */}
                <div className="mt-3 flex items-center justify-between rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2">
                  <span className="text-xs font-medium text-[#111827]">
                    Receiver Delivery OTP
                  </span>
                  <span className="text-sm font-extrabold text-[#DC2626]">
                    {spotlight.otpCode}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-center text-xs text-[#6B7280]">
                No active parcel to track yet. Book a parcel to monitor its bus live here.
              </div>
            )}
          </div>

          {/* Quick Customer Actions */}
          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-bold text-[#111827]">Quick Customer Actions</p>
            <Link
              to={
                spotlight
                  ? `/live-tracking?id=${encodeURIComponent(spotlight.bookingId)}`
                  : "/live-tracking"
              }
              className="flex h-10 w-full items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              Open Live Bus Map
            </Link>
            <Link
              to="/new-booking"
              className="flex h-10 w-full items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              Book New Parcel
            </Link>
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
