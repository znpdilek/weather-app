import type { PlaceDetail } from "../shared/weather.js";
import { ApiError } from "./http.js";
import { findCityWithNominatim } from "./nominatim.js";
import { findCityWithPhoton } from "./photon.js";

export async function reverseGeocode(lat: number, lon: number): Promise<PlaceDetail> {
  const place = await findCityWithPhoton(lat, lon).catch((error: unknown) => {
    // Yedek servis, koşulları gereği kod değiştirmeden kapatılabilmeli.
    if (process.env.DISABLE_NOMINATIM) throw error;
    return findCityWithNominatim(lat, lon);
  });
  if (!place) {
    throw new ApiError(404, "place_not_found", "Bu noktada bir yerleşim bulunamadı.");
  }
  return place;
}
