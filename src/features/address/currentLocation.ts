import * as Location from "expo-location";

import { lookupCoordinates } from "./census";
import type { AddressCandidate } from "./types";

export type LocationResult =
  | { kind: "ok"; candidate: AddressCandidate; searchText: string }
  | { kind: "denied" }
  | { kind: "unavailable" };

/**
 * "Use my location": one GPS reading, the phone's reverse geocoder for the street address,
 * and the Census coordinates lookup for the place codes. The renter confirms the result.
 */
export async function locateCurrentAddress(): Promise<LocationResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") {
    return { kind: "denied" };
  }
  try {
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const { latitude, longitude } = position.coords;
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    const geo = await lookupCoordinates(latitude, longitude).catch(() => null);

    const street = [place?.streetNumber, place?.street].filter(Boolean).join(" ");
    const city = place?.city ?? place?.subregion ?? "";
    const state = place?.region ?? "";
    const zip = place?.postalCode ?? "";
    const searchText = [street, city, `${state} ${zip}`.trim()].filter(Boolean).join(", ");
    if (!street && !city) {
      return { kind: "unavailable" };
    }
    return {
      kind: "ok",
      searchText,
      candidate: { line: searchText, street, city, state, zip, latitude, longitude, geo },
    };
  } catch {
    return { kind: "unavailable" };
  }
}
