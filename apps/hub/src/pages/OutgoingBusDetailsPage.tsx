import { useEffect, useState } from "react";
import { ArrowLeft, Bus, Clock, Package, User } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface OutgoingBusDetailsPageProps {
  busNumber?: string;
  onBack?: () => void;
}

export function OutgoingBusDetailsPage({ busNumber = "CP-3310", onBack }: OutgoingBusDetailsPageProps) {
  const [OUTGOING_PARCELS, setOutgoingParcels] = useState<
    { id: string; destination: string; status: string }[]
  >([]);

  useEffect(() => {
    let active = true;
    hubApi
      .getParcelsByBus(busNumber)
      .then((rows: ParcelRecord[]) => {
        if (!active) return;
        setOutgoingParcels(
          rows.map((r) => ({
            id: r.id,
            destination: r.destination,
            status: r.parcelStatus,
          }))
        );
      })
      .catch(() => {
        if (active) setOutgoingParcels([]);
      });
    return () => {
      active = false;
    };
  }, [busNumber]);
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Outgoing Buses</span>
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div className="flex items-center gap-2.5">
            <Bus className="h-5 w-5 text-[#DC2626]" />
            <div>
              <h2 className="text-lg font-bold text-[#111827]">Outgoing Details · {busNumber}</h2>
              <p className="text-xs text-[#6B7280]">Colombo Central Hub (CMB-01) → Kandy</p>
            </div>
          </div>
          <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#D97706]">Boarding</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Clock className="h-3.5 w-3.5" />
              <span>DEPARTURE</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">11:15 AM</p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>CONDUCTOR</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">A. Perera</p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Package className="h-3.5 w-3.5" />
              <span>ASSIGNED PARCELS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">18 Parcels</p>
          </div>
        </div>

        <h3 className="mt-6 text-sm font-bold text-[#111827]">Assigned Parcels on {busNumber}</h3>
        <div className="mt-3 divide-y divide-[#F3F4F6] text-sm">
          {OUTGOING_PARCELS.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-bold text-[#111827]">{p.id}</p>
                <p className="text-xs text-[#6B7280]">{p.destination}</p>
              </div>
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#D97706]">{p.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
