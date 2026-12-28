// Booking step 2: pick delivery service type, nearby hubs from public.hubs, and bus stops from public.route_stops.
import { useEffect, useState } from "react";
import { BackIconButton } from "@busbox/ui";
import { getProvinceForDistrict } from "../../constants/sriLankaLocations";
import {
  getAvailableHubs,
  getAvailableRoadsideStops,
  sortHubsByNearby,
  type AvailableHub,
  type AvailableRoadsideStop,
} from "../../services/parcelService";
import hubImg from "../../assets/portal/illustration-hub.svg";
import doorstepImg from "../../assets/booking/illustration-doorstep.svg";
import roadsideImg from "../../assets/booking/illustration-roadside.svg";

// Selected service type, handoff modes, and chosen hubs/stops.
export type RouteSelection = {
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "nearest-hub" | "roadside";
  destinationMethod: "nearest-hub" | "roadside";
  originHubId: string;
  destinationHubId: string;
  originStopName: string;
  destinationStopName: string;
};

type Props = {
  route: RouteSelection;
  senderDistrict: string;
  receiverDistrict: string;
  onChange: (updated: RouteSelection) => void;
  onBack: () => void;
  onNext: () => void;
};

// Clickable option card with a radio button and picture.
function RadioTile({
  selected,
  label,
  img,
  onClick,
}: {
  selected: boolean;
  label: string;
  img: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition ${
        selected
          ? "border-[#FECACA] bg-[#FEF2F2]"
          : "border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#FECACA]"
      }`}
    >
      <span
        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-[#DC2626]" : "border-[#9CA3AF]"
        }`}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-[#DC2626]" />}
      </span>

      <img src={img} alt="" className="h-11 w-14 shrink-0 object-contain" />

      <span
        className={`text-sm font-semibold ${
          selected ? "text-[#DC2626]" : "text-[#111827]"
        }`}
      >
        {label}
      </span>
    </button>
  );
}

// Shows the service type, live nearby hubs, and live roadside bus stops from Supabase.
export function BookingStepRoute({
  route,
  senderDistrict,
  receiverDistrict,
  onChange,
  onBack,
  onNext,
}: Props) {
  const [hubs, setHubs] = useState<AvailableHub[]>([]);
  const [stops, setStops] = useState<AvailableRoadsideStop[]>([]);
  const [loadingNetwork, setLoadingNetwork] = useState(true);
  const [error, setError] = useState("");

  // Load live hubs and roadside bus stops added by Admin & Bus Management.
  useEffect(() => {
    let active = true;
    setLoadingNetwork(true);
    Promise.all([getAvailableHubs(), getAvailableRoadsideStops()])
      .then(([hubList, stopList]) => {
        if (!active) return;
        setHubs(hubList);
        setStops(stopList);

        // Pre-select the closest distinct origin and destination hubs when none are chosen yet.
        if (hubList.length >= 2 && (!route.originHubId || !route.destinationHubId)) {
          const nearOrigin = sortHubsByNearby(
            hubList,
            senderDistrict,
            getProvinceForDistrict(senderDistrict)
          );
          const pickedOriginId = route.originHubId || nearOrigin[0].id;

          const nearDest = sortHubsByNearby(
            hubList.filter((h) => h.id !== pickedOriginId),
            receiverDistrict,
            getProvinceForDistrict(receiverDistrict)
          );
          const pickedDestId =
            route.destinationHubId && route.destinationHubId !== pickedOriginId
              ? route.destinationHubId
              : (nearDest[0]?.id ?? "");

          onChange({
            ...route,
            originHubId: pickedOriginId,
            destinationHubId: pickedDestId,
          });
        }
      })
      .finally(() => {
        if (active) setLoadingNetwork(false);
      });

    return () => {
      active = false;
    };
  }, [senderDistrict, receiverDistrict]);

  const originHubs = sortHubsByNearby(
    hubs,
    senderDistrict,
    getProvinceForDistrict(senderDistrict)
  );
  const destinationHubs = sortHubsByNearby(
    hubs,
    receiverDistrict,
    getProvinceForDistrict(receiverDistrict)
  );

  // Ensure origin and destination hubs are different before continuing.
  function handleContinue() {
    if (route.originHubId && route.destinationHubId && route.originHubId === route.destinationHubId) {
      setError("Origin hub and destination hub must be different.");
      return;
    }
    setError("");
    onNext();
  }

  const selectStyle =
    "h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] outline-none focus:border-[#DC2626]";

  return (
    <div className="space-y-5">
      {/* Service type selection */}
      <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-base font-bold text-[#111827]">Service type</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RadioTile
            selected={route.serviceType === "hub-roadside"}
            label="Hub or roadside"
            img={hubImg}
            onClick={() => onChange({ ...route, serviceType: "hub-roadside" })}
          />
          <RadioTile
            selected={route.serviceType === "door-to-door"}
            label="Door-to-door service"
            img={doorstepImg}
            onClick={() => onChange({ ...route, serviceType: "door-to-door" })}
          />
        </div>
      </div>

      {/* Origin and destination handoff options */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 md:grid-cols-2">
        {/* Origin side */}
        <div className="space-y-3">
          <div>
            <h3 className="text-base font-bold text-[#111827]">Origin</h3>
            <p className="text-xs text-[#6B7280]">
              How will the sender hand over the parcel?
            </p>
          </div>
          <div className="space-y-3">
            <RadioTile
              selected={route.originMethod === "nearest-hub"}
              label="Nearest hub"
              img={hubImg}
              onClick={() => onChange({ ...route, originMethod: "nearest-hub" })}
            />
            <RadioTile
              selected={route.originMethod === "roadside"}
              label="Roadside bus handoff"
              img={roadsideImg}
              onClick={() => onChange({ ...route, originMethod: "roadside" })}
            />
          </div>

          {/* Live nearby hub picker */}
          <div className="space-y-1.5 pt-2">
            <label className="block text-xs font-semibold text-[#111827]">
              {route.originMethod === "nearest-hub"
                ? "Select origin hub"
                : "Nearest connecting hub"}
            </label>
            <select
              value={route.originHubId}
              disabled={loadingNetwork}
              onChange={(e) => {
                setError("");
                onChange({ ...route, originHubId: e.target.value });
              }}
              className={selectStyle}
            >
              <option value="">
                {loadingNetwork ? "Loading hubs..." : "Select a BusBox hub"}
              </option>
              {originHubs.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.name} ({hub.code}){hub.isNearby ? " · Nearby" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Live roadside bus stop picker (when Roadside is chosen) */}
          {route.originMethod === "roadside" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Pickup bus stop
              </label>
              {stops.length > 0 ? (
                <select
                  value={route.originStopName}
                  onChange={(e) => onChange({ ...route, originStopName: e.target.value })}
                  className={selectStyle}
                >
                  <option value="">Select available roadside bus stop</option>
                  {stops.map((stop) => (
                    <option key={stop.id} value={stop.name}>
                      {stop.name} ({stop.routeName})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={route.originStopName}
                  onChange={(e) => onChange({ ...route, originStopName: e.target.value })}
                  placeholder="Enter roadside bus stop (e.g. Dehiwala Junction)"
                  className={selectStyle}
                />
              )}
            </div>
          )}
        </div>

        {/* Destination side */}
        <div className="space-y-3 md:border-l md:border-[#F3F4F6] md:pl-6">
          <div>
            <h3 className="text-base font-bold text-[#111827]">Destination</h3>
            <p className="text-xs text-[#6B7280]">
              How will the receiver collect the parcel?
            </p>
          </div>
          <div className="space-y-3">
            <RadioTile
              selected={route.destinationMethod === "nearest-hub"}
              label="Nearest hub"
              img={hubImg}
              onClick={() => onChange({ ...route, destinationMethod: "nearest-hub" })}
            />
            <RadioTile
              selected={route.destinationMethod === "roadside"}
              label="Roadside bus collection"
              img={roadsideImg}
              onClick={() => onChange({ ...route, destinationMethod: "roadside" })}
            />
          </div>

          {/* Live destination hub picker */}
          <div className="space-y-1.5 pt-2">
            <label className="block text-xs font-semibold text-[#111827]">
              {route.destinationMethod === "nearest-hub"
                ? "Select destination hub"
                : "Nearest destination hub"}
            </label>
            <select
              value={route.destinationHubId}
              disabled={loadingNetwork}
              onChange={(e) => {
                setError("");
                onChange({ ...route, destinationHubId: e.target.value });
              }}
              className={selectStyle}
            >
              <option value="">
                {loadingNetwork ? "Loading hubs..." : "Select a BusBox hub"}
              </option>
              {destinationHubs.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.name} ({hub.code}){hub.isNearby ? " · Nearby" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Live roadside collection stop picker */}
          {route.destinationMethod === "roadside" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Collection bus stop
              </label>
              {stops.length > 0 ? (
                <select
                  value={route.destinationStopName}
                  onChange={(e) =>
                    onChange({ ...route, destinationStopName: e.target.value })
                  }
                  className={selectStyle}
                >
                  <option value="">Select available roadside bus stop</option>
                  {stops.map((stop) => (
                    <option key={stop.id} value={stop.name}>
                      {stop.name} ({stop.routeName})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={route.destinationStopName}
                  onChange={(e) =>
                    onChange({ ...route, destinationStopName: e.target.value })
                  }
                  placeholder="Enter roadside bus stop (e.g. Jaffna Bus Stand)"
                  className={selectStyle}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {/* Footer bar */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <BackIconButton onClick={onBack} ariaLabel="Back to sender and receiver" />
          <span className="text-xs font-medium text-[#6B7280]">Step 2 of 3</span>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-7 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Continue to parcel
        </button>
      </div>
    </div>
  );
}
