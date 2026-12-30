// Shows parcels and route details for a selected incoming bus.
import { useEffect, useState } from "react";
import { ArrowLeft, Bus, Clock, Package, User } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface IncomingBusDetailsPageProps {
  busNumber?: string;
  tripRoute?: string;
  tripTime?: string;
  conductor?: string;
  tripStatus?: string;
  onBack?: () => void;
}

// Loads and displays parcels assigned to the selected incoming bus.
export function IncomingBusDetailsPage({
  busNumber,
  tripRoute,
  tripTime,
  conductor,
  tripStatus,
  onBack,
}: IncomingBusDetailsPageProps) {
  const selectedBusNumber = busNumber?.trim() ?? "";
  // Keep the assigned parcels and request status for the selected bus.
  const [incomingParcels, setIncomingParcels] = useState<
    { id: string; sender: string; receiver: string; status: string }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!selectedBusNumber) {
      setIncomingParcels([]);
      setLoadError(null);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setLoadError(null);
    hubApi
      .getParcelsByBus(selectedBusNumber)
      .then((rows: ParcelRecord[]) => {
        if (!active) return;
        setIncomingParcels(
          rows.map((r) => ({
            id: r.id,
            sender: r.sender,
            receiver: r.receiver,
            status: r.parcelStatus,
          }))
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setIncomingParcels([]);
          setLoadError(error instanceof Error ? error.message : "Unable to load parcels for this bus.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBusNumber]);
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Incoming Buses</span>
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div className="flex items-center gap-2.5">
            <Bus className="h-5 w-5 text-[#DC2626]" />
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Incoming Details · {selectedBusNumber || "No bus selected"}
              </h2>
              <p className="text-xs text-[#6B7280]">
                {tripRoute && tripRoute !== "—" ? `Trip ${tripRoute}` : "Route details unavailable"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-bold text-[#DC2626]">
            {tripStatus && tripStatus !== "—" ? tripStatus : "Trip status unavailable"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Clock className="h-3.5 w-3.5" />
              <span>SCHEDULE</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {tripTime && tripTime !== "—" ? tripTime : "Unavailable"}
            </p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>CONDUCTOR</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {conductor && conductor !== "—" ? conductor : "Unavailable"}
            </p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Package className="h-3.5 w-3.5" />
              <span>PARCELS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {isLoading ? "Loading..." : loadError ? "Unavailable" : `${incomingParcels.length} parcels`}
            </p>
          </div>
        </div>

        <h3 className="mt-6 text-sm font-bold text-[#111827]">
          Parcels on {selectedBusNumber || "selected bus"}
        </h3>
        <div className="mt-3 divide-y divide-[#F3F4F6] text-sm">
          {!selectedBusNumber ? (
            <p className="py-4 text-center text-xs text-[#6B7280]">Select a bus to view its parcels.</p>
          ) : isLoading ? (
            <p className="py-4 text-center text-xs text-[#6B7280]">Loading parcels...</p>
          ) : loadError ? (
            <p role="alert" className="py-4 text-center text-xs text-[#B91C1C]">{loadError}</p>
          ) : incomingParcels.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#6B7280]">No parcels are assigned to this bus.</p>
          ) : (
            incomingParcels.map((parcel) => (
              <div key={parcel.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-bold text-[#111827]">{parcel.id}</p>
                  <p className="text-xs text-[#6B7280]">{parcel.sender} → {parcel.receiver}</p>
                </div>
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">{parcel.status}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
