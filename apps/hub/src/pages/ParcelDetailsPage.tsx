import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ParcelDetailsPageProps {
  parcelId?: string;
  source?: "customer" | "conductor";
  onBack?: () => void;
  onViewRoute?: () => void;
}

interface ParcelEventRow {
  id: string;
  title: string;
  created_at: string;
}

export function ParcelDetailsPage({
  parcelId = "BBX-90421",
  source = "customer",
  onBack,
  onViewRoute,
}: ParcelDetailsPageProps) {
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [events, setEvents] = useState<ParcelEventRow[]>([]);

  useEffect(() => {
    let active = true;
    hubApi.findParcelById(parcelId).then((data) => {
      if (active) setParcel(data);
    });
    hubApi.getParcelEvents(parcelId).then((data) => {
      if (active) setEvents(data as ParcelEventRow[]);
    });
    return () => {
      active = false;
    };
  }, [parcelId]);
  return (
    <div className="space-y-5">
      {/* Top Action Row */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onViewRoute}
          className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#B91C1C]"
        >
          View Assigned Route
        </button>
      </div>

      {/* Parcel ID Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-6 py-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">PARCEL ID</p>
          <h2 className="mt-0.5 text-2xl font-extrabold text-[#111827]">{parcelId}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
            {source === "conductor" ? "Received from Conductor" : "Received from Customer"}
          </span>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
            {parcel?.parcelStatus ?? "Ready"}
          </span>
        </div>
      </div>

      {/* 2-Column Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left 2/3 */}
        <div className="space-y-5 lg:col-span-2">
          {/* Sender and receiver */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Sender and receiver</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#6B7280]">Sender</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.sender ?? "Kasun Silva"}</p>
                <p className="text-xs text-[#6B7280]">+94 71 000 0421 · Colombo 05</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Receiver</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.receiver ?? "Nimali Perera"}</p>
                <p className="text-xs text-[#6B7280]">+94 77 000 0421 · Kandy</p>
              </div>
            </div>
          </div>

          {/* Parcel and route */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Parcel and route</h3>
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs text-[#6B7280]">Parcel description</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">Boxed clothing and household linen</p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-b border-[#F3F4F6] pb-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#6B7280]">Actual weight</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">2.4 kg</p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280]">Dimensions</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">32 × 24 × 18 cm</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#6B7280]">Origin</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.origin ?? "Colombo Central Hub (CMB-01)"}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280]">Destination</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">{parcel?.destination ?? "Kandy Central Hub (KDY-01)"}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280]">Current hub</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">Colombo Central Hub (CMB-01)</p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280]">Received date and time</p>
                  <p className="mt-1 text-sm font-bold text-[#111827]">15 Dec 2026, 15:40 SLST</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="space-y-5">
          {/* Submission / Handover & acceptance */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">
              {source === "conductor" ? "Conductor handover & acceptance" : "Customer submission & acceptance"}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[#6B7280]">
                  {source === "conductor" ? "Conductor handover" : "Customer submission"}
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">15 Dec 2026, 15:34 SLST</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">
                  {source === "conductor" ? "Incoming bus" : "Submission source"}
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {source === "conductor" ? "NB-4412 (S. Kumara)" : "Walk-in drop-off"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Hub accepted at</p>
                <p className="mt-1 text-sm font-bold text-[#111827]">15 Dec 2026, 15:40 SLST</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">
                  {source === "conductor" ? "Confirmed via" : "Accepted by"}
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {source === "conductor" ? "Conductor QR Scan" : "Amna Perera"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
                Accepted at hub
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
                Verified
              </span>
            </div>
          </div>

          {/* Parcel journey */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Parcel journey</h3>
            <div className="mt-4 space-y-4">
              {events.length > 0 ? (
                events.map((ev, idx) => (
                  <div key={ev.id} className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${idx === 0 ? "bg-[#DC2626]" : "bg-[#9CA3AF]"}`} />
                    <div>
                      <p className="text-sm font-bold text-[#111827]">{ev.title}</p>
                      <p className="text-xs text-[#6B7280]">{new Date(ev.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                    <div>
                      <p className="text-sm font-bold text-[#111827]">Accepted at Colombo Central Hub</p>
                      <p className="text-xs text-[#6B7280]">15 Dec 2026, 15:40 SLST</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CA3AF]" />
                    <div>
                      <p className="text-sm font-bold text-[#111827]">Submitted by customer</p>
                      <p className="text-xs text-[#6B7280]">15 Dec 2026, 15:34 SLST</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
