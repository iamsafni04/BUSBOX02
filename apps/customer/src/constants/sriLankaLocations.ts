// All 9 Sri Lankan provinces and 25 districts used across Sign-Up, Booking, and nearby hub matching.

export const SRI_LANKA_PROVINCES = [
  "Western",
  "Central",
  "Southern",
  "Northern",
  "Eastern",
  "North Western",
  "North Central",
  "Uva",
  "Sabaragamuwa",
] as const;

export type SriLankaProvince = (typeof SRI_LANKA_PROVINCES)[number];

// Districts grouped under each Sri Lankan province.
export const DISTRICTS_BY_PROVINCE: Record<SriLankaProvince, string[]> = {
  Western: ["Colombo", "Gampaha", "Kalutara"],
  Central: ["Kandy", "Matale", "Nuwara Eliya"],
  Southern: ["Galle", "Matara", "Hambantota"],
  Northern: ["Jaffna", "Kilinochchi", "Mannar", "Mullaitivu", "Vavuniya"],
  Eastern: ["Batticaloa", "Ampara", "Trincomalee"],
  "North Western": ["Kurunegala", "Puttalam"],
  "North Central": ["Anuradhapura", "Polonnaruwa"],
  Uva: ["Badulla", "Monaragala"],
  Sabaragamuwa: ["Ratnapura", "Kegalle"],
};

// Flat sorted list of all 25 Sri Lankan districts.
export const SRI_LANKA_DISTRICTS: string[] = Object.values(DISTRICTS_BY_PROVINCE)
  .flat()
  .sort((a, b) => a.localeCompare(b));

// Find which province a chosen district belongs to (returns "" if not found).
export function getProvinceForDistrict(district: string): string {
  const clean = district.trim().toLowerCase();
  if (!clean) return "";

  for (const province of SRI_LANKA_PROVINCES) {
    const match = DISTRICTS_BY_PROVINCE[province].find(
      (d) => d.toLowerCase() === clean
    );
    if (match) return province;
  }
  return "";
}

// Return districts filtered by a chosen province, or all 25 districts if no province is selected.
export function getDistrictsForProvince(province: string): string[] {
  if (province in DISTRICTS_BY_PROVINCE) {
    return DISTRICTS_BY_PROVINCE[province as SriLankaProvince];
  }
  return SRI_LANKA_DISTRICTS;
}
