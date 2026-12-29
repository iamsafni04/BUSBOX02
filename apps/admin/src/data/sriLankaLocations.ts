// Structured Sri Lanka Province -> District -> Place/City dataset generated from LK.txt (1,837 places).
import rawLocations from "./sriLankaLocations.json";

export interface SriLankaPlaceEntry {
  name: string;
  postal: string;
}

export interface SriLankaFlatPlace {
  name: string;
  postal: string;
  district: string;
  province: string;
  label: string;
}

type LocationTree = Record<string, Record<string, SriLankaPlaceEntry[]>>;

const locationTree = rawLocations as LocationTree;

/** Alphabetically sorted list of all 9 Sri Lankan provinces from LK.txt. */
export const SRI_LANKA_PROVINCES: string[] = Object.keys(locationTree).sort((a, b) =>
  a.localeCompare(b)
);

/** Returns all districts belonging to a selected Sri Lankan province. */
export function getDistrictsForProvince(province: string): string[] {
  const distMap = locationTree[province];
  return distMap ? Object.keys(distMap).sort((a, b) => a.localeCompare(b)) : [];
}

/** Returns all towns/cities/places belonging to a selected province and district. */
export function getPlacesForDistrict(province: string, district: string): SriLankaPlaceEntry[] {
  return locationTree[province]?.[district] ?? [];
}

/** Flattened alphabetically sorted list of all 1,837 Sri Lankan places for route origin, destination, and stop pickers. */
export const ALL_SRI_LANKA_PLACES: SriLankaFlatPlace[] = (() => {
  const list: SriLankaFlatPlace[] = [];
  for (const province of SRI_LANKA_PROVINCES) {
    for (const district of getDistrictsForProvince(province)) {
      for (const place of getPlacesForDistrict(province, district)) {
        list.push({
          name: place.name,
          postal: place.postal,
          district,
          province,
          label: `${place.name} (${district}${place.postal ? ` · ${place.postal}` : ""})`,
        });
      }
    }
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
})();
