// Corporate sign-up: collects business details
import { useState } from "react";
import { BackIconButton } from "@busbox/ui";
import businessImg from "../../assets/auth/illustration-business-account-lg.svg";
import {
  SRI_LANKA_PROVINCES,
  getDistrictsForProvince,
  getProvinceForDistrict,
} from "../../constants/sriLankaLocations";

// Form fields - Corporate Sign-Up 
export type CorporateDetailsData = {
  fullName: string;
  lastName: string;
  companyName: string;
  businessEmail: string;
  address: string;
  postalCode: string;
  district: string;
  province: string;
};

type Props = {
  data: CorporateDetailsData;
  onChange: (field: keyof CorporateDetailsData, value: string) => void;
  onBack: () => void;
  onNext: () => void;
};

// 2-column Corporate Details form and validatation.
export function CorporateStepDetails({ data, onChange, onBack, onNext }: Props) {
  const [error, setError] = useState("");
  const availableDistricts = getDistrictsForProvince(data.province);

  // Auto-fill province when a Sri Lankan district is selected.
  function handleDistrictChange(district: string) {
    onChange("district", district);
    const matchedProvince = getProvinceForDistrict(district);
    if (matchedProvince) {
      onChange("province", matchedProvince);
    }
  }

  // Filter districts when a province is selected and clear mismatching district.
  function handleProvinceChange(province: string) {
    onChange("province", province);
    if (province && data.district && getProvinceForDistrict(data.district) !== province) {
      onChange("district", "");
    }
  }

  // Check required details and continuing to Business Registration.
  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    if (!data.fullName.trim() || !data.companyName.trim() || !data.businessEmail.trim()) {
      setError("Please enter your name, business name, and business email.");
      return;
    }
    setError("");
    onNext();
  }

  const inputStyle =
    "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#DC2626]";

  return (
    <form onSubmit={handleNext} className="space-y-5">
      {/* top-header of sign-up form*/}
      <div className="relative space-y-1.5 pr-20">
        <p className="text-[11px] font-bold tracking-wide text-[#B91C1C]">
          02 . CORPORATE DETAILS
        </p>
        <h2 className="text-[28px] leading-tight font-extrabold text-[#111827]">
          Enter your business details
        </h2>
        <img
          src={businessImg}
          alt=""
          className="absolute top-0 right-0 h-16 w-19 object-contain"
        />
      </div>

      {/* Sign-up form details */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="corp-fullname" className="block text-xs font-semibold text-[#111827]">
              Full name
            </label>
            <input
              id="corp-fullname"
              type="text"
              value={data.fullName}
              onChange={(e) => onChange("fullName", e.target.value)}
              placeholder="Enter full name"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="corp-lastname" className="block text-xs font-semibold text-[#111827]">
              Last name
            </label>
            <input
              id="corp-lastname"
              type="text"
              value={data.lastName}
              onChange={(e) => onChange("lastName", e.target.value)}
              placeholder="Enter last name"
              className={inputStyle}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="corp-company" className="block text-xs font-semibold text-[#111827]">
              Business or company name
            </label>
            <input
              id="corp-company"
              type="text"
              value={data.companyName}
              onChange={(e) => onChange("companyName", e.target.value)}
              placeholder="Enter registered business name"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="corp-email" className="block text-xs font-semibold text-[#111827]">
              Business email
            </label>
            <input
              id="corp-email"
              type="email"
              value={data.businessEmail}
              onChange={(e) => onChange("businessEmail", e.target.value)}
              placeholder="name@company.lk"
              className={inputStyle}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="corp-address" className="block text-xs font-semibold text-[#111827]">
              Address
            </label>
            <input
              id="corp-address"
              type="text"
              value={data.address}
              onChange={(e) => onChange("address", e.target.value)}
              placeholder="Building number and street"
              className={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="corp-postal" className="block text-xs font-semibold text-[#111827]">
              Postal code
            </label>
            <input
              id="corp-postal"
              type="text"
              value={data.postalCode}
              onChange={(e) => onChange("postalCode", e.target.value)}
              placeholder="Enter postal code"
              className={inputStyle}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="corp-district" className="block text-xs font-semibold text-[#111827]">
              District
            </label>
            <select
              id="corp-district"
              value={data.district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className={inputStyle}
            >
              <option value="">Select district</option>
              {availableDistricts.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="corp-province" className="block text-xs font-semibold text-[#111827]">
              Province
            </label>
            <select
              id="corp-province"
              value={data.province}
              onChange={(e) => handleProvinceChange(e.target.value)}
              className={inputStyle}
            >
              <option value="">Select province</option>
              {SRI_LANKA_PROVINCES.map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3 pt-1">
        <BackIconButton onClick={onBack} ariaLabel="Back to account type" />
        <button
          type="submit"
          className="h-11 flex-1 cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          Next
        </button>
      </div>
    </form>
  );
}