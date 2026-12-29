import type { CitySuggestion } from "../shared/weather.js";
import { fetchUpstream } from "./http.js";

interface GeocodingResponse {
  /** Sonuç yoksa alan hiç gelmez. */
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    /** GeoNames kodu; yerleşimler "PPL" ile başlar (havalimanı, dağ vb. hariç). */
    feature_code?: string;
    country_code?: string;
    admin1?: string;
  }>;
}

export async function searchCities(query: string): Promise<CitySuggestion[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "20");
  url.searchParams.set("language", "tr");

  const { results = [] } = await fetchUpstream<GeocodingResponse>(url);
  return results.flatMap((place) =>
    place.feature_code?.startsWith("PPL") && place.country_code
      ? [
          {
            name: place.name,
            country: place.country_code.toUpperCase(),
            state: place.admin1,
            lat: place.latitude,
            lon: place.longitude
          }
        ]
      : []
  );
}
