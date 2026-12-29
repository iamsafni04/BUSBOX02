import { useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Package } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface RecentActivityRow {
  id: string;
  route: string;
  activity: string;
  time: string;
  badgeClass: string;
}

export function DashboardPage({
  hubName = "Colombo Central Hub",
  hubCode = "CMB-01",
  onFindParcel,
  onNavigate,
}: {
  hubName?: string;
  hubCode?: string;
  onFindParcel?: (parcelId: string) => void;
  onNavigate?: (path: string) => void;
}) {
  const [parcelId, setParcelId] = useState("");
  const [foundParcel, setFoundParcel] = useState<string | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivityRow[]>([]);
  const [awaitingParcels, setAwaitingParcels] = useState<ParcelRecord[]>([]);
  const [counts, setCounts] = useState({
    parcelsReceived: 0,
    readyForDispatch: 0,
    incomingBuses: 0,
    outgoingBuses: 0,
  });

  useEffect(() => {
    let active = true;
    hubApi
      .getDashboardCounts(hubName)
      .then((data) => {
        if (active) setCounts(data);
      })
      .catch(() => {});
    hubApi
      .getAwaitingParcels(hubName)
      .then((rows) => {
        if (active) setAwaitingParcels(rows);
      })
      .catch(() => {
        if (active) setAwaitingParcels([]);
      });
    hubApi
      .getRecentParcelActivities(5)
      .then((rows) => {
        if (active) setRecentActivity(rows);
      })
      .catch(() => {
        if (active) setRecentActivity([]);
      });
    return () => {
      active = false;
    };
  }, [hubName]);

  const handleFind = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parcelId.trim();
    if (!target) {
      setFoundParcel("Please enter a Parcel ID.");
      return;
    }
    try {
      const found = await hubApi.findParcelById(target);
      if (!found) {
        setFoundParcel(`No parcel found with ID "${target}".`);
        return;
      }
      if (onFindParcel) {
        onFindParcel(found.id);
      } else {
        setFoundParcel(`${found.id} — ${found.parcelStatus} (${found.origin} → ${found.destination})`);
      }
    } catch (err) {
      setFoundParcel(err instanceof Error ? err.message : "Failed to look up parcel.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Find Parcel Card */}
      <form
        onSubmit={handleFind}
        className="rounded-2xl border border-[#E5E7EB] bg-white px-6 py-5"
      >
        <h2 className="text-base font-bold text-[#111827]">Find Parcel</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={parcelId}
            onChange={(e) => setParcelId(e.target.value)}
            placeholder="Enter Parcel ID or Booking Number..."
            className="min-w-[260px] flex-1 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#DC2626] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
          >
            Find Parcel
          </button>
        </div>
        {foundParcel && (
          <p className="mt-3 rounded-lg bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#059669]">
            {foundParcel}
          </p>
        )}
      </form>

      {/* Today at Hub */}
      <div>
        <h2 className="text-base font-bold text-[#111827]">
          Today at {hubName} ({hubCode})
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Parcels received", value: counts.parcelsReceived, path: "/parcels/received/customer", icon: <Package className="h-4 w-4 text-[#DC2626]" /> },
            { label: "Ready for dispatch", value: counts.readyForDispatch, path: "/parcels/sent/conductor", icon: <Package className="h-4 w-4 text-[#DC2626]" /> },
            { label: "Incoming buses", value: counts.incomingBuses, path: "/buses/incoming", icon: <ArrowDownToLine className="h-4 w-4 text-[#DC2626]" /> },
            { label: "Outgoing buses", value: counts.outgoingBuses, path: "/buses/outgoing", icon: <ArrowUpFromLine className="h-4 w-4 text-[#DC2626]" /> },
          ].map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate?.(kpi.path)}
              className="cursor-pointer rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left shadow-xs transition hover:border-[#DC2626]/40 hover:bg-[#FEF2F2]/30"
            >
              <p className="text-sm font-bold text-[#111827]">{kpi.label}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-3xl font-extrabold text-[#111827]">{kpi.value}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF2F2]">
                  {kpi.icon}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Awaiting Customer Drop-off */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="flex items-center justify-between border-b border-[#F3F4F6] px-6 py-4">
          <h3 className="text-base font-bold text-[#111827]">Awaiting Customer Drop-off</h3>
          <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
            {awaitingParcels.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F3F4F6] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="px-6 py-3">PARCEL</th>
                <th className="px-6 py-3">SENDER → RECEIVER</th>
                <th className="px-6 py-3 text-right">DESTINATION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {awaitingParcels.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-6 text-center text-xs text-[#6B7280]">
                    No parcels awaiting drop-off.
                  </td>
                </tr>
              ) : (
                awaitingParcels.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => onFindParcel?.(p.id)}
                    className="cursor-pointer hover:bg-[#F9FAFB]"
                  >
                    <td className="px-6 py-3.5 font-bold text-[#111827]">{p.id}</td>
                    <td className="px-6 py-3.5 text-xs text-[#4B5563]">
                      {p.sender} → {p.receiver}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs font-medium text-[#6B7280]">
                      {p.destination}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent parcel activity */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#F3F4F6] px-6 py-4">
          <h3 className="text-base font-bold text-[#111827]">Recent parcel activity</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F3F4F6] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="px-6 py-3">PARCEL</th>
                <th className="px-6 py-3">ACTIVITY</th>
                <th className="px-6 py-3 text-right">TIME</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {recentActivity.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-6 text-center text-xs text-[#6B7280]">
                    No recent parcel activity found.
                  </td>
                </tr>
              ) : (
                recentActivity.map((row, idx) => (
                  <tr key={`${row.id}-${idx}`} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3.5">
                      <p className="font-bold text-[#111827]">{row.id}</p>
                      <p className="text-xs text-[#6B7280]">{row.route}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${row.badgeClass}`}>
                        {row.activity}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs font-medium text-[#6B7280]">{row.time}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
