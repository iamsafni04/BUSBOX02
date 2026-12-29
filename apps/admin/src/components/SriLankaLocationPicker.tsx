// Reusable Sri Lanka Province -> District -> City/Place dropdown components powered by LK.txt.
import { useMemo, useState } from "react";
import {
  ALL_SRI_LANKA_PLACES,
  SRI_LANKA_PROVINCES,
  getDistrictsForProvince,
  getPlacesForDistrict,
} from "../data/sriLankaLocations";

interface SriLankaCascadeDropdownsProps {
  province: string;
  district: string;
  place: string;
  onChange: (next: { province: string; district: string; place: string }) => void;
  required?: boolean;
  placeLabel?: string;
}

/**
 * Renders three cascading dropdowns (Province -> District -> City / Place) populated from LK.txt.
 * Changing a parent resets child selections cleanly so combinations always stay geographically valid.
 */
export function SriLankaCascadeDropdowns({
  province,
  district,
  place,
  onChange,
  required = true,
  placeLabel = "City / Place",
}: SriLankaCascadeDropdownsProps) {
  const districts = useMemo(() => getDistrictsForProvince(province), [province]);
  const places = useMemo(() => getPlacesForDistrict(province, district), [province, district]);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <label className="text-xs font-semibold text-[#374151]">Province</label>
        <select
          value={province}
          required={required}
          onChange={(e) => {
            const nextProvince = e.target.value;
            const nextDistricts = getDistrictsForProvince(nextProvince);
            const nextDistrict = nextDistricts[0] ?? "";
            const nextPlaces = getPlacesForDistrict(nextProvince, nextDistrict);
            onChange({
              province: nextProvince,
              district: nextDistrict,
              place: nextPlaces[0]?.name ?? "",
            });
          }}
          className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#DC2626]"
        >
          <option value="">Select province...</option>
          {SRI_LANKA_PROVINCES.map((prov) => (
            <option key={prov} value={prov}>
              {prov}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#374151]">District</label>
        <select
          value={district}
          required={required}
          disabled={!province}
          onChange={(e) => {
            const nextDistrict = e.target.value;
            const nextPlaces = getPlacesForDistrict(province, nextDistrict);
            onChange({
              province,
              district: nextDistrict,
              place: nextPlaces[0]?.name ?? "",
            });
          }}
          className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#DC2626] disabled:bg-gray-50 disabled:text-[#9CA3AF]"
        >
          <option value="">Select district...</option>
          {districts.map((dist) => (
            <option key={dist} value={dist}>
              {dist}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#374151]">{placeLabel}</label>
        <select
          value={place}
          required={required}
          disabled={!district}
          onChange={(e) => onChange({ province, district, place: e.target.value })}
          className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#DC2626] disabled:bg-gray-50 disabled:text-[#9CA3AF]"
        >
          <option value="">Select place...</option>
          {places.map((item) => (
            <option key={`${item.postal}-${item.name}`} value={item.name}>
              {item.name} {item.postal ? `(${item.postal})` : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface SriLankaPlaceDropdownProps {
  label: string;
  value: string;
  onChange: (placeName: string) => void;
  required?: boolean;
  placeholder?: string;
}

/**
 * Renders a searchable Sri Lanka Place/City dropdown across all 1,837 places in LK.txt.
 * Typing in the quick filter narrows the dropdown options immediately.
 */
export function SriLankaPlaceDropdown({
  label,
  value,
  onChange,
  required = false,
  placeholder = "Select Sri Lankan city / place...",
}: SriLankaPlaceDropdownProps) {
  const [filter, setFilter] = useState("");

  const filteredPlaces = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return ALL_SRI_LANKA_PLACES;
    return ALL_SRI_LANKA_PLACES.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.province.toLowerCase().includes(q) ||
        p.postal.includes(q)
    );
  }, [filter]);

  return (
    <div>
      <label className="text-xs font-semibold text-[#374151]">{label}</label>
      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter city, district, or postal..."
        className="mt-1 w-full rounded-t-xl border border-b-0 border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#111827] placeholder:text-[#9CA3AF] outline-none focus:border-[#DC2626]"
      />
      <select
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-b-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#DC2626]"
      >
        <option value="">{placeholder}</option>
        {filteredPlaces.map((p) => (
          <option key={`${p.province}-${p.district}-${p.postal}-${p.name}`} value={p.name}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );
}
