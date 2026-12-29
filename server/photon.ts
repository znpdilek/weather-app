import type { PlaceDetail } from "../shared/weather.js";
import { fetchUpstream } from "./http.js";

interface PhotonResponse {
  features: Array<{ properties: { name?: string; state?: string; countrycode?: string } }>;
}

/** Yanıt gelmezse uzatmadan yedek servise geçilir. */
const PHOTON_OPTIONS = { timeoutMs: 2500, retry: false };

const NON_LATIN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;

export async function findCityWithPhoton(lat: number, lon: number): Promise<PlaceDetail | null> {
  const local = await findCity(lat, lon);
  if (!local) return null;
  // Varsayılan yanıt yerel dildedir ("İzmir", "東京都"); Latin dışı alfabelerde İngilizcesini iste.
  return NON_LATIN.test(local.name) ? ((await findCity(lat, lon, "en").catch(() => null)) ?? local) : local;
}

async function findCity(lat: number, lon: number, lang?: string): Promise<PlaceDetail | null> {
  const url = new URL("https://photon.komoot.io/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("limit", "1");
  url.searchParams.set("layer", "city");
  url.searchParams.set("radius", "30");
  if (lang) url.searchParams.set("lang", lang);

  const { features } = await fetchUpstream<PhotonResponse>(url, PHOTON_OPTIONS);
  const place = features[0]?.properties;
  if (!place?.name || !place.countrycode) return null;
  return { name: place.name, state: place.state, country: place.countrycode.toUpperCase() };
}
