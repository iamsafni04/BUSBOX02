// Lists parcels awaiting receiver collection or conductor dispatch.
import { useEffect, useState } from "react";
import { Building2, Bus, KeyRound, Search } from "lucide-react";
import { HUB_CONFIG } from "../constants/hubConfig";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface SentParcel {
  id: string;
  destinationHub: string;
  bus: string;
  route: string;
  assignedDate: string;
  handoverStatus: string;
  confirmedAt: string;
}

// Pick a badge color that matches the handover status.
function badgeStyle(status: string) {
  if (status === "Received by Conductor" || status === "Collected" || status === "DELIVERED") {
    return "bg-[#ECFDF5] text-[#059669]";
  }
  if (status === "Handover Exception") return "bg-[#FEF2F2] text-[#DC2626]";
  if (status === "Assigned to Bus") return "bg-[#F3F4F6] text-[#374151]";
  return "bg-[#FEF3C7] text-[#D97706]";
}

// Shows parcels sent to receivers or assigned for conductor dispatch.
export function SentParcelsPage({
  mode = "conductor",
  hubName,
  onVerifyOtp,
  onViewDetails,
}: {
  mode?: "receiver" | "conductor";
  hubName?: string;
  onVerifyOtp?: (parcelId: string) => void;
  onViewDetails?: (parcelId: string) => void;
}) {
  // Keep the selected list, search, parcel rows, and OTP feedback.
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
  const [otpParcel, setOtpParcel] = useState<SentParcel | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [rows, setRows] = useState<SentParcel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setRows([]);
    hubApi
      .getSentParcels(mode, subTab, hubName)
      .then((data: ParcelRecord[]) => {
        if (!active) return;
        setRows(
          data.map((d) => ({
            id: d.id,
            destinationHub: d.destination,
            bus: d.bus,
            route: `${d.origin} → ${d.destination}`,
            assignedDate: d.timestamp,
            handoverStatus: d.handoverStatus,
            confirmedAt: d.handoverStatus === "Received by Conductor" ? d.timestamp : "—",
          }))
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setRows([]);
          setLoadError(error instanceof Error ? error.message : "Unable to load outgoing parcels.");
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
      r.bus.toLowerCase().includes(query.toLowerCase()) ||
      r.destinationHub.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Main Table Card */}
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
            {mode === "receiver"
              ? "Dispatched to Receiver (OTP Collection)"
              : subTab === "hub"
              ? "Hub List — Assigned to outgoing buses"
              : "Conductor List — Confirmed by conductors"}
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
              placeholder="Parcel reference, bus or destination"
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
                <th className="px-4 py-3">DESTINATION HUB</th>
                <th className="px-4 py-3">BUS</th>
                <th className="px-4 py-3">ROUTE</th>
                <th className="px-4 py-3">ASSIGNED DATE</th>
                <th className="px-4 py-3">HANDOVER</th>
                <th className="px-4 py-3">CONFIRMED AT</th>
                <th className="px-6 py-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {loadError ? (
                <tr>
                  <td role="alert" colSpan={8} className="px-6 py-6 text-center text-sm text-[#B91C1C]">
                    {loadError}
                  </td>
                </tr>
              ) : isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-6 text-center text-sm text-[#6B7280]">
                    Loading outgoing parcels...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-6 text-center text-sm text-[#6B7280]">
                    No parcels match this view.
                  </td>
                </tr>
              ) : filtered.map((row) => (
                <tr key={row.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-6 py-3.5 font-bold text-[#111827]">{row.id}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.destinationHub}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.bus}</td>
                  <td className="px-4 py-3.5 text-[#374151]">{row.route}</td>
                  <td className="px-4 py-3.5 text-xs text-[#6B7280]">{row.assignedDate}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeStyle(row.handoverStatus)}`}>
                      {row.handoverStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#6B7280]">{row.confirmedAt}</td>
                  <td className="px-6 py-3.5 text-right">
                    {mode === "receiver" && row.handoverStatus === "Awaiting Collection" ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (onVerifyOtp) {
                            onVerifyOtp(row.id);
                          } else {
                            setOtpParcel(row);
                            setOtpVerified(false);
                            setOtpInput("");
                            setOtpError(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B91C1C]"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Verify OTP</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onViewDetails && onViewDetails(row.id)}
                        className="rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                      >
                        View Details
                      </button>
                    )}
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

      {/* Receiver OTP Modal */}
      {otpParcel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#111827]">Receiver OTP Verification · {otpParcel.id}</h3>
            <p className="mt-1 text-xs text-[#6B7280]">Enter the 6-digit OTP provided by the receiver.</p>

            {otpVerified ? (
              <p className="mt-4 rounded-xl bg-[#ECFDF5] p-3 text-sm font-semibold text-[#059669]">
                OTP verified! Parcel {otpParcel.id} marked as Collected.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={HUB_CONFIG.otpLength}
                  pattern={`[0-9]{${HUB_CONFIG.otpLength}}`}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:border-[#DC2626] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isVerifyingOtp}
                  onClick={async () => {
                    setOtpError(null);
                    setIsVerifyingOtp(true);
                    try {
                      const result = await hubApi.verifyReceiverOtp(otpParcel.id, otpInput);
                      if (result.success) setOtpVerified(true);
                      else setOtpError(result.message);
                    } catch (error) {
                      setOtpError(error instanceof Error ? error.message : "Unable to verify this OTP.");
                    } finally {
                      setIsVerifyingOtp(false);
                    }
                  }}
                  className="w-full rounded-xl bg-[#DC2626] py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isVerifyingOtp ? "Verifying..." : "Confirm Collection"}
                </button>
                {otpError && (
                  <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                    {otpError}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setOtpParcel(null)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
