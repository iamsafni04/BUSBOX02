import { Check, Minus, Plus } from "lucide-react";

const EVENTS = [
  {
    title: "Received at Galle Hub",
    meta: "15 Dec, 09:15 · Verified & paid",
    status: "Completed",
    dotClass: "bg-[#059669]",
    badgeClass: "bg-[#ECFDF5] text-[#059669]",
  },
  {
    title: "Conductor handover",
    meta: "15 Dec, 10:00 · Conductor confirmed · SP-8820",
    status: "Completed",
    dotClass: "bg-[#059669]",
    badgeClass: "bg-[#ECFDF5] text-[#059669]",
  },
  {
    title: "Arrived at Colombo Central Hub",
    meta: "15 Dec, 15:25 · Unloaded at Bay 04",
    status: "Current Hub",
    dotClass: "bg-[#DC2626]",
    badgeClass: "bg-[#FEF3C7] text-[#D97706]",
  },
  {
    title: "Dispatch to Kandy Hub",
    meta: "Scheduled 17:30 · CP-3310",
    status: "Upcoming",
    dotClass: "border border-[#9CA3AF] bg-white",
    badgeClass: "text-[#6B7280]",
  },
];

export function ParcelTrackingPage() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      {/* Parcel journey */}
      <h2 className="text-base font-bold text-[#111827]">Parcel journey</h2>

      <div className="mt-4 rounded-xl bg-[#F9FAFB] px-6 py-5">
        <div className="relative flex items-start justify-between gap-2">
          {/* Progress Line */}
          <div className="absolute left-[10%] right-[10%] top-4 flex h-1">
            <div className="h-full w-1/2 rounded-l-full bg-[#059669]" />
            <div className="h-full w-1/2 rounded-r-full bg-[#DC2626]" />
          </div>

          {/* Step 1: Galle Hub */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#059669] bg-white text-[#059669]">
              <Check className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">Galle Hub</p>
            <p className="text-[11px] font-medium text-[#059669]">Origin · Completed</p>
          </div>

          {/* Bus 1 */}
          <div className="relative z-10 hidden flex-1 flex-col items-center pt-8 text-center sm:flex">
            <p className="text-xs font-bold text-[#111827]">SP-8820</p>
            <p className="text-[11px] text-[#6B7280]">Confirmed</p>
          </div>

          {/* Step 2: Colombo Central Hub */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DC2626] bg-white text-[#DC2626]">
              <Plus className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">Colombo Central Hub</p>
            <p className="text-[11px] font-medium text-[#DC2626]">Transfer hub · Current hub</p>
          </div>

          {/* Bus 2 */}
          <div className="relative z-10 hidden flex-1 flex-col items-center pt-8 text-center sm:flex">
            <p className="text-xs font-bold text-[#111827]">CP-3310</p>
            <p className="text-[11px] text-[#6B7280]">Scheduled · 17:30</p>
          </div>

          {/* Step 3: Kandy Hub */}
          <div className="relative z-10 flex flex-1 flex-col items-center text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9CA3AF] bg-white text-[#6B7280]">
              <Minus className="h-4 w-4" />
            </span>
            <p className="mt-2 text-xs font-bold text-[#111827]">Kandy Hub</p>
            <p className="text-[11px] text-[#6B7280]">Destination · Upcoming</p>
          </div>
        </div>
      </div>

      {/* Tracking events */}
      <h3 className="mt-6 text-base font-bold text-[#111827]">Tracking events</h3>
      <div className="mt-3 space-y-3">
        {EVENTS.map((ev) => (
          <div
            key={ev.title}
            className="flex items-center justify-between gap-4 rounded-xl bg-[#F9FAFB] px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ev.dotClass}`} />
              <div>
                <p className="text-sm font-bold text-[#111827]">{ev.title}</p>
                <p className="text-xs text-[#6B7280]">{ev.meta}</p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ev.badgeClass}`}>
              {ev.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
