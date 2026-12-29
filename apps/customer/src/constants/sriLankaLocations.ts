// All 9 Sri Lankan provinces, 25 districts, and 1,800+ towns with postal codes used across Sign-Up and Booking.
import rawTowns from "./sriLankaTowns.json";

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

export type SriLankaTown = {
  town: string;
  postal: string;
  district: string;
  province: string;
};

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

// Normalize minor spelling differences (e.g. Moneragala -> Monaragala) to match our 25 district names.
function normalizeDistrictName(raw: string): string {
  const clean = raw.trim();
  if (clean.toLowerCase() === "moneragala") return "Monaragala";
  return clean;
}

// Kilinochchi towns (not included in the base postal file) so all 25 districts have town options.
const KILINOCHCHI_TOWNS: SriLankaTown[] = [
  { town: "Kilinochchi", postal: "44000", district: "Kilinochchi", province: "Northern" },
  { town: "Paranthan", postal: "44008", district: "Kilinochchi", province: "Northern" },
  { town: "Pallai", postal: "44006", district: "Kilinochchi", province: "Northern" },
  { town: "Pooneryn", postal: "44010", district: "Kilinochchi", province: "Northern" },
  { town: "Elephant Pass", postal: "44004", district: "Kilinochchi", province: "Northern" },
];

// Full normalized list of Sri Lankan towns with postal code, district, and province.
const ALL_TOWNS: SriLankaTown[] = [
  ...(rawTowns as Array<{ town: string; postal: string; district: string; province: string }>).map(
    (entry) => {
      const district = normalizeDistrictName(entry.district);
      return {
        town: entry.town.trim(),
        postal: entry.postal.trim(),
        district,
        province: getProvinceForDistrict(district) || entry.province.replace(/\s+Province$/i, ""),
      };
    }
  ),
  ...KILINOCHCHI_TOWNS,
];

// Pre-sorted unique list of all town names across Sri Lanka.
const ALL_TOWN_NAMES: string[] = Array.from(new Set(ALL_TOWNS.map((t) => t.town))).sort((a, b) =>
  a.localeCompare(b)
);

// Find which province a chosen district belongs to (returns "" if not found).
export function getProvinceForDistrict(district: string): string {
  const clean = normalizeDistrictName(district).toLowerCase();
  if (!clean) return "";

  for (const province of SRI_LANKA_PROVINCES) {
    const match = DISTRICTS_BY_PROVINCE[province].find((d) => d.toLowerCase() === clean);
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

// Return sorted unique towns inside a chosen district, or all Sri Lankan towns if no district is selected.
export function getTownsForDistrict(district: string): string[] {
  const clean = normalizeDistrictName(district).toLowerCase();
  if (!clean) return ALL_TOWN_NAMES;

  const matching = ALL_TOWNS.filter((t) => t.district.toLowerCase() === clean).map((t) => t.town);
  return Array.from(new Set(matching)).sort((a, b) => a.localeCompare(b));
}

// Look up postal code, district, and province for a selected town (preferring the currently chosen district).
export function findTownDetails(town: string, district?: string): SriLankaTown | null {
  const cleanTown = town.trim().toLowerCase();
  if (!cleanTown) return null;

  const cleanDistrict = district ? normalizeDistrictName(district).toLowerCase() : "";
  if (cleanDistrict) {
    const exact = ALL_TOWNS.find(
      (t) => t.town.toLowerCase() === cleanTown && t.district.toLowerCase() === cleanDistrict
    );
    if (exact) return exact;
  }

  return ALL_TOWNS.find((t) => t.town.toLowerCase() === cleanTown) ?? null;
}
