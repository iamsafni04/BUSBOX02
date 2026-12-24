// Booking step 2: pick delivery service type and pickup/drop-off options.
import { BackIconButton } from "@busbox/ui";
import hubImg from "../../assets/portal/illustration-hub.svg";
import doorstepImg from "../../assets/booking/illustration-doorstep.svg";
import roadsideImg from "../../assets/booking/illustration-roadside.svg";

// Selected service type and pickup/drop-off options.
export type RouteSelection = {
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "nearest-hub" | "roadside";
  destinationMethod: "nearest-hub" | "roadside";
};

type Props = {
  route: RouteSelection;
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

// Shows the service type, origin, and destination option cards.
export function BookingStepRoute({ route, onChange, onBack, onNext }: Props) {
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
        </div>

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
        </div>
      </div>

      {/* Footer bar */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <BackIconButton onClick={onBack} ariaLabel="Back to sender and receiver" />
          <span className="text-xs font-medium text-[#6B7280]">Step 2 of 3</span>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-7 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Continue to parcel
        </button>
      </div>
    </div>
  );
}