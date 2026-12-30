// Shows parcel and bus information for a conductor handover.
import { useEffect, useState } from "react";
import { ArrowLeft, Bus, Package, User } from "lucide-react";
import { hubApi, type ParcelRecord } from "../services/hubApi";

interface ConductorHandoverPageProps {
  parcelId?: string;
  onBack?: () => void;
}

// Loads and displays the parcel selected for a conductor handover.
export function ConductorHandoverPage({ parcelId, onBack }: ConductorHandoverPageProps) {
  const selectedParcelId = parcelId?.trim() ?? "";
  // Track the parcel lookup while the selected parcel changes.
  const [parcel, setParcel] = useState<ParcelRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!selectedParcelId) {
      setParcel(null);
      setLoadError(null);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setLoadError(null);
    hubApi
      .findParcelById(selectedParcelId)
      .then((result) => {
        if (active) setParcel(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setParcel(null);
          setLoadError(error instanceof Error ? error.message : "Unable to load parcel details.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedParcelId]);

  const handoverStatus = parcel?.handoverStatus || parcel?.parcelStatus || "Status unavailable";
  const route =
    parcel?.origin && parcel.destination
      ? `${parcel.origin} → ${parcel.destination}`
      : "Route details are not available.";

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#374151] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Handed Over to Conductor</span>
      </button>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              Conductor Handover · {parcel?.bookingNumber || selectedParcelId || "No parcel selected"}
            </h2>
            <p className="text-xs text-[#6B7280]">{route}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-bold text-[#374151]">
            <span>{handoverStatus}</span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Bus className="h-3.5 w-3.5" />
              <span>ASSIGNED BUS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {parcel?.bus && parcel.bus !== "—" ? parcel.bus : "Not assigned"}
            </p>
            <p className="text-xs text-[#6B7280]">
              Destination: {parcel?.destination || "Not available"}
            </p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <User className="h-3.5 w-3.5" />
              <span>CONDUCTOR</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">Not available</p>
            <p className="text-xs text-[#6B7280]">Conductor details are not provided for this parcel.</p>
          </div>

          <div className="rounded-xl bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <Package className="h-3.5 w-3.5" />
              <span>PARCEL STATUS</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#111827]">
              {isLoading ? "Loading..." : parcel?.parcelStatus || "Not available"}
            </p>
            <p className="text-xs text-[#6B7280]">
              {parcel?.timestamp ? `Created: ${parcel.timestamp}` : "—"}
            </p>
          </div>
        </div>

        {loadError && (
          <p role="alert" className="mt-4 text-sm font-semibold text-[#B91C1C]">{loadError}</p>
        )}
        {!selectedParcelId && (
          <p className="mt-4 text-sm text-[#6B7280]">Select a parcel to view its handover details.</p>
        )}
        {!isLoading && selectedParcelId && !loadError && !parcel && (
          <p className="mt-4 text-sm text-[#6B7280]">No parcel was found for this ID.</p>
        )}
      </div>
    </div>
  );
}
