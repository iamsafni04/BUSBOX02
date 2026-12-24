// Customer Home Dashboard
import { Link } from "react-router-dom";
import { LiveBusMarker } from "@busbox/ui";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { CUSTOMER_SHIPMENTS } from "../services/customerData";
import busKpiImg from "../assets/portal/illustration-booking-bus.svg";
import trackingKpiImg from "../assets/portal/illustration-tracking.svg";
import hubKpiImg from "../assets/portal/illustration-hub.svg";
import historyKpiImg from "../assets/portal/illustration-history.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Top four dashboard card with logo
const kpiCards = [
  { label: "Active Shipments", value: "18", img: busKpiImg },
  { label: "In Transit Now", value: "7", img: trackingKpiImg },
  { label: "Ready for Collection", value: "3", img: hubKpiImg },
  { label: "Delivered This Month", value: "142", img: historyKpiImg },
];

//   badge colors matching each shipment status pill.
function getStatusStyle(label: string) {
  if (label === "In Transit") return "bg-[#FEF2F2] text-[#DC2626]";
  if (label === "At Hub" || label === "QR Labeled") return "bg-amber-50 text-amber-700";
  return "bg-emerald-50 text-emerald-700";
}

//shows the main Customer Overview dashboard inside CustomerPortalShell.
export function DashboardPage({ onCustomerCareClick }: Props) {
  return (
    <CustomerPortalShell
      title="Dashboard Overview"
      subtitle="Apex Auto Parts • B2B"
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
              <p className="mt-2 text-3xl font-extrabold text-[#111827]">{card.value}</p>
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
                {CUSTOMER_SHIPMENTS.map((item) => {
                  const displayStatus =
                    item.bookingId === "BB-2026-8411"
                      ? "At Hub"
                      : item.bookingId === "BB-2026-8408"
                        ? "Ready"
                        : item.statusLabel;

                  return (
                    <tr key={item.bookingId} className="hover:bg-[#F9FAFB]">
                      <td className="px-3.5 py-4 font-bold text-[#111827]">
                        {item.bookingId}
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
                          className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${getStatusStyle(displayStatus)}`}
                        >
                          {displayStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right card: live bus tracking spotlight */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Live Bus Spotlight</h2>
            <p className="text-xs text-[#6B7280]">Your closest arriving parcel</p>

            {/* Shared directionalop-down bus marker from @busbox/ui */}
            <div className="my-4 flex justify-center">
              <LiveBusMarker direction="East" size={44} />
            </div>

            {/* Active bus summary box */}
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#111827]">BB-2026-8412</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  ETA 18 min
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                Moratuwa → Colombo → Batticaloa → Jaffna
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Bus C • NP-GA-2104 • Passing Kilinochchi
              </p>

              {/* Progress bar */}
              <div className="mt-3 h-1.5 w-full rounded-full bg-[#E5E7EB]">
                <div className="h-1.5 w-3/4 rounded-full bg-[#DC2626]" />
              </div>

              {/* Delivery OTP box */}
              <div className="mt-3 flex items-center justify-between rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2">
                <span className="text-xs font-medium text-[#111827]">
                  Receiver Delivery OTP
                </span>
                <span className="text-sm font-extrabold text-[#DC2626]">#4821</span>
              </div>
            </div>

            {/* Route stop statuses */}
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111827]">Colombo Central Hub</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  QR Labeled
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111827]">Batticaloa Transfer Hub</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Transferred
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111827]">Jaffna / Roadside Stop</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                  Arriving
                </span>
              </div>
            </div>
          </div>

          {/* Quick Customer Actions */}
          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-bold text-[#111827]">Quick Customer Actions</p>
            <Link
              to="/live-tracking"
              className="flex h-10 w-full items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              Open Live Bus Map
            </Link>
            <Link
              to="/new-booking"
              className="flex h-10 w-full items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] hover:bg-red-100"
            >
              Estimate Parcel Tariff
            </Link>
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}