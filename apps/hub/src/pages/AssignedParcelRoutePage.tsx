import { useEffect, useState } from "react";
import { ArrowLeft, ArrowLeftRight, Check, Flag } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface AssignedParcelRoutePageProps {
  parcelId?: string;
  onBack?: () => void;
}

export function AssignedParcelRoutePage({ parcelId = "BBX-90418", onBack }: AssignedParcelRoutePageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);

  useEffect(() => {
    let active = true;
    if (!parcelId) return;
    hubApi
      .findParcelById(parcelId)
      .then((data) => {
        if (active) setParcel(data);
      })
      .catch(() => {
        if (active) setParcel(null);
      });
    return () => {
      active = false;
    };
  }, [parcelId]);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6]"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">PARCEL ID</p>
            <h2 className="mt-0.5 text-2xl font-extrabold text-[#111827]">{parcel?.id ?? parcelId}</h2>
          </div>
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
            {parcel?.parcelStatus ?? "Tracking"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-[#6B7280]">Origin hub</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Destination hub</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Current parcel location</p>
            <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.bus ? `Bus ${parcel.bus}` : "Colombo Central Hub"}</p>
            <p className="text-xs text-[#6B7280]">{parcel?.timestamp ?? "—"}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <h3 className="text-base font-bold text-[#111827]">Route journey</h3>

          <div className="relative mt-5 flex items-start justify-between px-4">
            <div className="absolute left-[14%] right-[14%] top-4 flex items-center">
              <div className="h-0.5 w-1/2 bg-[#059669]" />
              <div className="h-0.5 w-1/2 border-t-2 border-dashed border-[#DC2626]" />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#059669] bg-white text-[#059669]">
                <Check className="h-4 w-4" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.origin ?? "—"}</p>
              <p className="text-[11px] text-[#6B7280]">Origin hub</p>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DC2626] bg-white text-[#DC2626]">
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">Colombo Central Hub</p>
              <p className="text-[11px] text-[#6B7280]">Transfer hub · last confirmed</p>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9CA3AF] bg-white text-[#6B7280]">
                <Flag className="h-3.5 w-3.5" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#111827]">{parcel?.destination ?? "—"}</p>
              <p className="text-[11px] text-[#6B7280]">Destination hub</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">LEG 01</p>
                <p className="text-sm font-bold text-[#111827]">{parcel?.origin ?? "—"} → Colombo Central Hub</p>
                <p className="text-xs text-[#6B7280]">Assigned bus {parcel?.bus ?? "—"} · {parcel?.origin ?? "—"} → Colombo</p>
              </div>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">
                Completed
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5E7EB] pt-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#6B7280]">Scheduled departure</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Scheduled arrival</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Actual departure</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Actual arrival</p>
                <p className="mt-0.5 font-bold text-[#111827]">15 Dec, 15:25</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">Conductor handover confirmed 15 Dec, 10:00 SLST.</p>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FEF2F2] px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              <span>Transfer at Colombo Central Hub</span>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
              Transfer pending
            </span>
          </div>

          <div className="mt-3 rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">LEG 02</p>
                <p className="text-sm font-bold text-[#111827]">Colombo Central Hub → {parcel?.destination ?? "—"}</p>
                <p className="text-xs text-[#6B7280]">Assigned bus {parcel?.bus ?? "—"} · Colombo → {parcel?.destination ?? "—"}</p>
              </div>
              <span className="text-xs font-semibold text-[#6B7280]">Upcoming</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5E7EB] pt-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#6B7280]">Scheduled departure</p>
                <p className="mt-0.5 font-bold text-[#111827]">17:30 SLST</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Scheduled arrival</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Actual departure</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
              <div>
                <p className="text-[#6B7280]">Actual arrival</p>
                <p className="mt-0.5 font-bold text-[#111827]">-</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">Onward handover and departure are not confirmed.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">Route map</h3>
          <p className="mt-0.5 text-xs text-[#6B7280]">Schematic · not to scale · not live GPS</p>

          <div className="mt-4 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <svg viewBox="0 0 240 160" className="h-44 w-full">
              <line x1="40" y1="125" x2="115" y2="80" stroke="#059669" strokeWidth="3" />
              <line x1="115" y1="80" x2="200" y2="40" stroke="#DC2626" strokeWidth="3" strokeDasharray="6 5" />
              <circle cx="40" cy="125" r="5" fill="#059669" />
              <circle cx="115" cy="80" r="6" fill="#DC2626" />
              <circle cx="200" cy="40" r="5" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2.5" />
              <text x="20" y="145" fontSize="10" fontWeight="700" fill="#111827">Galle Hub</text>
              <text x="122" y="96" fontSize="10" fontWeight="700" fill="#111827">Colombo Central Hub</text>
              <text x="155" y="28" fontSize="10" fontWeight="700" fill="#111827">Kandy Hub</text>
            </svg>
          </div>

          <div className="mt-3 flex items-center gap-4 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#059669]" />
              <span>Confirmed travel</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#DC2626]" />
              <span>Assigned only</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
