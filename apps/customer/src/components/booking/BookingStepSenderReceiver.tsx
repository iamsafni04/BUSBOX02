// Booking step 1: sender and receiver contact and address forms.
import { useState } from "react";
import {
  SRI_LANKA_DISTRICTS,
  findTownDetails,
  getTownsForDistrict,
} from "../../constants/sriLankaLocations";
import senderImg from "../../assets/booking/illustration-sender.svg";
import receiverImg from "../../assets/booking/illustration-receiver.svg";

// Fields used for both sender and receiver.
export type PartyDetails = {
  name: string;
  phone: string;
  addressLine1: string;
  city: string;
  district: string;
  postalCode: string;
};

type Props = {
  sender: PartyDetails;
  receiver: PartyDetails;
  onSenderChange: (field: keyof PartyDetails, value: string) => void;
  onReceiverChange: (field: keyof PartyDetails, value: string) => void;
  onNext: () => void;
};

// Shows Sender and Receiver forms side by side.
export function BookingStepSenderReceiver({
  sender,
  receiver,
  onSenderChange,
  onReceiverChange,
  onNext,
}: Props) {
  const [error, setError] = useState("");
  const senderTowns = getTownsForDistrict(sender.district);
  const receiverTowns = getTownsForDistrict(receiver.district);

  // Pick a sender city and auto-fill its matching district and postal code.
  function handleSenderCityChange(city: string) {
    onSenderChange("city", city);
    const info = findTownDetails(city, sender.district);
    if (info) {
      if (info.district) onSenderChange("district", info.district);
      if (info.postal) onSenderChange("postalCode", info.postal);
    }
  }

  // Update sender district and clear city if it does not belong to the new district.
  function handleSenderDistrictChange(district: string) {
    onSenderChange("district", district);
    if (district && sender.city && !getTownsForDistrict(district).includes(sender.city)) {
      onSenderChange("city", "");
    }
  }

  // Pick a receiver city and auto-fill its matching district and postal code.
  function handleReceiverCityChange(city: string) {
    onReceiverChange("city", city);
    const info = findTownDetails(city, receiver.district);
    if (info) {
      if (info.district) onReceiverChange("district", info.district);
      if (info.postal) onReceiverChange("postalCode", info.postal);
    }
  }

  // Update receiver district and clear city if it does not belong to the new district.
  function handleReceiverDistrictChange(district: string) {
    onReceiverChange("district", district);
    if (district && receiver.city && !getTownsForDistrict(district).includes(receiver.city)) {
      onReceiverChange("city", "");
    }
  }

  // Make sure both sender and receiver names are filled before continuing.
  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!sender.name.trim() || !receiver.name.trim()) {
      setError("Please enter both sender and receiver names to continue.");
      return;
    }
    setError("");
    onNext();
  }

  const inputStyle =
    "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]";

  return (
    <form onSubmit={handleContinue} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left card: Sender details */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111827]">Sender information</h2>
            <img src={senderImg} alt="" className="h-10 w-12 object-contain" />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Full name / business
            </label>
            <input
              type="text"
              value={sender.name}
              onChange={(e) => onSenderChange("name", e.target.value)}
              placeholder="Enter sender name"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Phone number
            </label>
            <div className="flex h-11 items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 focus-within:border-[#DC2626]">
              <span className="text-sm text-[#111827]">+94</span>
              <span className="h-5 w-px bg-[#E5E7EB]" />
              <input
                type="tel"
                value={sender.phone}
                onChange={(e) => onSenderChange("phone", e.target.value)}
                placeholder="77 000 0000"
                className="w-full bg-transparent text-sm text-[#111827] placeholder-[#6B7280] outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <p className="text-xs font-bold text-[#111827]">Address</p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Address line 1
              </label>
              <input
                type="text"
                value={sender.addressLine1}
                onChange={(e) => onSenderChange("addressLine1", e.target.value)}
                placeholder="House or building number and street"
                className={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">City</label>
                <select
                  value={sender.city}
                  onChange={(e) => handleSenderCityChange(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select city</option>
                  {senderTowns.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">District</label>
                <select
                  value={sender.district}
                  onChange={(e) => handleSenderDistrictChange(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select district</option>
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">Postal code</label>
                <input
                  type="text"
                  value={sender.postalCode}
                  onChange={(e) => onSenderChange("postalCode", e.target.value)}
                  placeholder="Enter postal code"
                  className={inputStyle}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right card: Receiver details */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111827]">Receiver information</h2>
            <img src={receiverImg} alt="" className="h-10 w-12 object-contain" />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Full name / business
            </label>
            <input
              type="text"
              value={receiver.name}
              onChange={(e) => onReceiverChange("name", e.target.value)}
              placeholder="S. Piraveen — Northern Auto Spares"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Phone number
            </label>
            <div className="flex h-11 items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 focus-within:border-[#DC2626]">
              <span className="text-sm text-[#111827]">+94</span>
              <span className="h-5 w-px bg-[#E5E7EB]" />
              <input
                type="tel"
                value={receiver.phone}
                onChange={(e) => onReceiverChange("phone", e.target.value)}
                placeholder="77 458 9210"
                className="w-full bg-transparent text-sm text-[#111827] placeholder-[#6B7280] outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <p className="text-xs font-bold text-[#111827]">Address</p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Address line 1
              </label>
              <input
                type="text"
                value={receiver.addressLine1}
                onChange={(e) => onReceiverChange("addressLine1", e.target.value)}
                placeholder="House or building number and street"
                className={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">City</label>
                <select
                  value={receiver.city}
                  onChange={(e) => handleReceiverCityChange(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select city</option>
                  {receiverTowns.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">District</label>
                <select
                  value={receiver.district}
                  onChange={(e) => handleReceiverDistrictChange(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select district</option>
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111827]">Postal code</label>
                <input
                  type="text"
                  value={receiver.postalCode}
                  onChange={(e) => onReceiverChange("postalCode", e.target.value)}
                  placeholder="Enter postal code"
                  className={inputStyle}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {/* Bottom bar with Continue button */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-medium text-[#6B7280]">Step 1 of 3</span>
        <button
          type="submit"
          className="h-11 cursor-pointer rounded-xl bg-[#DC2626] px-7 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Continue to route
        </button>
      </div>
    </form>
  );
}