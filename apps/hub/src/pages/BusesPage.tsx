// Lists incoming or outgoing trips and opens the selected bus details.
import { useEffect, useState } from "react";
import { ArrowLeft, Bus } from "lucide-react";
import { hubApi } from "../services/hubApi";

export interface BusItem {
  id: string;
  busNumber: string;
  route: string;
  time: string;
  parcels: number | null;
  conductor: string;
  status: string;
}

type UnknownRecord = Record<string, unknown>;

// Check values from Supabase before reading fields from them.
function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Supabase relations can arrive as one row or as a list of rows.
function firstRelatedRecord(value: unknown): UnknownRecord | null {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return isRecord(firstValue) ? firstValue : null;
}

// Return a readable placeholder when a trip field is missing.
function getText(record: UnknownRecord | null, key: string): string {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value : "—";
}

// Loads bus trips and shows details for the trip the operator selects.
export function BusesPage({
  mode,
  onOpenDetails,
}: {
  mode: "incoming" | "outgoing";
  onOpenDetails?: (bus: BusItem) => void;
}) {
  // Keep the loaded trips, selected trip, and request status for this screen.
  const [selectedBus, setSelectedBus] = useState<BusItem | null>(null);
  const [buses, setBuses] = useState<BusItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setBuses([]);
    setSelectedBus(null);
    hubApi
      .getTrips()
      .then((data) => {
        if (!active) return;
        setLoadError(null);
        setBuses(
          data.map((tripValue: unknown) => {
            const trip = isRecord(tripValue) ? tripValue : null;
            const assignment = firstRelatedRecord(trip?.trip_assignments);
            const bus = firstRelatedRecord(assignment?.buses);
            const conductor = firstRelatedRecord(assignment?.profiles);
            const departureAt = getText(trip, "departure_at");

            return {
              id: getText(trip, "id"),
              busNumber: getText(bus, "plate_number"),
              route: getText(trip, "trip_number"),
              time: departureAt === "—" ? "—" : departureAt.slice(11, 16) || "—",
              parcels: null,
              conductor: getText(conductor, "display_name"),
              status: getText(trip, "status"),
            };
          })
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setBuses([]);
        setLoadError(error instanceof Error ? error.message : "Unable to load bus trips.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);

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
                {mode === "incoming" ? "Incoming Trip Details" : "Outgoing Trip Details"} · {selectedBus.busNumber}
              </h2>
              <p className="text-xs text-[#6B7280]">
                Trip {selectedBus.route} · Status: {selectedBus.status}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-[#F3F4F6] px-3 py-1 text-[#374151]">
                {selectedBus.parcels === null ? "Parcel count unavailable" : `${selectedBus.parcels} assigned`}
              </span>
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
                <tr>
                  <td colSpan={6} className="px-6 py-6 text-center text-xs text-[#6B7280]">
                    Parcel records are not loaded in this trip summary.
                  </td>
                </tr>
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
            {loadError ? (
              <tr>
                <td role="alert" colSpan={7} className="px-6 py-6 text-center text-sm text-[#B91C1C]">
                  {loadError}
                </td>
              </tr>
            ) : isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-6 text-center text-sm text-[#6B7280]">
                  Loading bus trips...
                </td>
              </tr>
            ) : buses.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-6 text-center text-xs text-[#6B7280]">
                  No trip records are available.
                </td>
              </tr>
            ) : buses.map((bus) => (
              <tr key={bus.id} className="hover:bg-[#F9FAFB]">
                <td className="px-6 py-3.5 font-bold text-[#111827]">
                  <span className="inline-flex items-center gap-2">
                    <Bus className="h-4 w-4 text-[#DC2626]" />
                    {bus.busNumber}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-[#374151]">{bus.route}</td>
                <td className="px-4 py-3.5 text-[#6B7280]">{bus.time}</td>
                <td className="px-4 py-3.5 text-[#374151]">{bus.conductor}</td>
                <td className="px-4 py-3.5 font-semibold text-[#111827]">{bus.parcels ?? "—"}</td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex rounded-full bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
                    {bus.status}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenDetails) onOpenDetails(bus);
                      else setSelectedBus(bus);
                    }}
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
