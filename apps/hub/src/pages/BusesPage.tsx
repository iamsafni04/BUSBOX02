import { useState } from "react";
import { ArrowLeft, Bus } from "lucide-react";

interface BusItem {
  busNumber: string;
  route: string;
  time: string;
  parcels: number;
  conductor: string;
  status: "Arriving" | "Arrived" | "Boarding" | "Departed";
}

const INCOMING_BUSES: BusItem[] = [
  { busNumber: "SP-8820", route: "Galle → Colombo", time: "ETA 10:45", parcels: 14, conductor: "S. Kumara", status: "Arriving" },
  { busNumber: "NB-4412", route: "Kurunegala → Colombo", time: "Arrived 09:30", parcels: 9, conductor: "R. Bandara", status: "Arrived" },
];

const OUTGOING_BUSES: BusItem[] = [
  { busNumber: "CP-3310", route: "Colombo → Kandy", time: "Departs 11:15", parcels: 18, conductor: "A. Perera", status: "Boarding" },
  { busNumber: "WP-7731", route: "Colombo → Jaffna", time: "Departed 08:30", parcels: 24, conductor: "K. Silva", status: "Departed" },
];

const ASSIGNED_PARCELS = [
  { id: "BBX-90621", description: "Printed documents", destination: "Jaffna Hub", assignedAt: "15:40", status: "Received by Conductor", confirmedAt: "16:25" },
  { id: "BBX-90622", description: "Padded book parcel", destination: "Jaffna Hub", assignedAt: "15:40", status: "Received by Conductor", confirmedAt: "16:25" },
  { id: "BBX-90623", description: "Household linen", destination: "Jaffna Hub", assignedAt: "15:40", status: "Received by Conductor", confirmedAt: "16:26" },
  { id: "BBX-90624", description: "Sealed stationery carton", destination: "Jaffna Hub", assignedAt: "15:41", status: "Received by Conductor", confirmedAt: "16:26" },
];

export function BusesPage({ mode }: { mode: "incoming" | "outgoing" }) {
  const [selectedBus, setSelectedBus] = useState<BusItem | null>(null);
  const buses = mode === "incoming" ? INCOMING_BUSES : OUTGOING_BUSES;

  if (selectedBus) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedBus(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {mode === "incoming" ? "Incoming" : "Outgoing"} Buses</span>
        </button>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                {mode === "incoming" ? "Conductor Handover Summary" : "Assigned parcels"} · {selectedBus.busNumber}
              </h2>
              <p className="text-xs text-[#6B7280]">{selectedBus.route} • Confirmed on QR scan</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-[#F3F4F6] px-3 py-1 text-[#374151]">{selectedBus.parcels} assigned</span>
              <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[#059669]">{selectedBus.parcels} confirmed</span>
              <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[#D97706]">0 pending</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-y border-[#F3F4F6] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  <th className="px-6 py-3">PARCEL ID</th>
                  <th className="px-4 py-3">DESCRIPTION</th>
                  <th className="px-4 py-3">DESTINATION HUB</th>
                  <th className="px-4 py-3">ASSIGNED AT (SLST)</th>
                  <th className="px-4 py-3">HANDOVER STATUS</th>
                  <th className="px-6 py-3">CONFIRMED AT (SLST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {ASSIGNED_PARCELS.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3.5 font-bold text-[#111827]">{p.id}</td>
                    <td className="px-4 py-3.5 text-[#374151]">{p.description}</td>
                    <td className="px-4 py-3.5 text-[#374151]">{p.destination}</td>
                    <td className="px-4 py-3.5 text-[#6B7280]">{p.assignedAt}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#6B7280]">{p.confirmedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white">
      <div className="border-b border-[#F3F4F6] px-6 py-4">
        <h2 className="text-lg font-bold text-[#111827]">
          {mode === "incoming" ? "Incoming Buses" : "Outgoing Buses"}
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#F3F4F6] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              <th className="px-6 py-3">BUS</th>
              <th className="px-4 py-3">ROUTE</th>
              <th className="px-4 py-3">SCHEDULE</th>
              <th className="px-4 py-3">CONDUCTOR</th>
              <th className="px-4 py-3">PARCELS</th>
              <th className="px-4 py-3">STATUS</th>
              <th className="px-6 py-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {buses.map((b) => (
              <tr key={b.busNumber} className="hover:bg-[#F9FAFB]">
                <td className="px-6 py-3.5 font-bold text-[#111827]">
                  <span className="inline-flex items-center gap-2">
                    <Bus className="h-4 w-4 text-[#DC2626]" />
                    {b.busNumber}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-[#374151]">{b.route}</td>
                <td className="px-4 py-3.5 text-[#6B7280]">{b.time}</td>
                <td className="px-4 py-3.5 text-[#374151]">{b.conductor}</td>
                <td className="px-4 py-3.5 font-semibold text-[#111827]">{b.parcels}</td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex rounded-full bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
                    {b.status}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedBus(b)}
                    className="rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                  >
                    {mode === "incoming" ? "Handover Summary" : "Assigned Parcels"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
