import type { PlaceDetail } from "../shared/weather.js";
import { fetchUpstream } from "./http.js";

interface NominatimResponse {
  /** Açık denizde adres yerine `error` alanı gelir. */
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    province?: string;
    state?: string;
    country_code?: string;
  };
}

/**
 * Yalnızca Photon yanıt vermediğinde kullanılan yedek.
 * Kullanım koşulları: en fazla 1 istek/sn, tanımlayıcı User-Agent, otomatik tamamlama yasak.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export async function findCityWithNominatim(lat: number, lon: number): Promise<PlaceDetail | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("zoom", "10");
  url.searchParams.set("accept-language", "tr,en");

  const { address } = await fetchUpstream<NominatimResponse>(url, {
    retry: false,
    headers: { "User-Agent": "modern-weather-web/1.0" }
  });
  const name = address?.city ?? address?.town ?? address?.village ?? address?.municipality;
  if (!name || !address?.country_code) return null;
  return { name, state: address.province ?? address.state, country: address.country_code.toUpperCase() };
}
