import type { ApiErrorBody, CurrentWeather, PlaceDetail } from "@shared/weather";
import { STATIC_CITIES } from "@/data/static-cities";

const PHOTON_URL = "https://photon.komoot.io/api";

export interface CitySuggestion {
  name: string;
  country: string;
  state?: string;
  lat: number;
  lon: number;
}

async function getJson<T>(path: string, lat: number, lon: number, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${path}?${new URLSearchParams({ lat: String(lat), lon: String(lon) })}`, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(body?.error.message ?? "Veri alınamadı. Lütfen tekrar dene.");
  }
  return (await response.json()) as T;
}

export function fetchWeather(lat: number, lon: number, signal?: AbortSignal): Promise<CurrentWeather> {
  return getJson<CurrentWeather>("/api/weather", lat, lon, signal);
}

export function fetchPlace(lat: number, lon: number, signal?: AbortSignal): Promise<PlaceDetail> {
  return getJson<PlaceDetail>("/api/place", lat, lon, signal);
}

/** Eyalet / bolge sufikslerini sadelestirir */
export function sanitizeAdminSuffix(label: string): string {
  return label
    .replace(/\s+Metropolitan Municipality\s*/i, "")
    .replace(/\s+Metropolitan Borough\s*/i, "")
    .replace(/\s+Province\s*/i, "")
    .replace(/\s+Region\s*$/i, "")
    .replace(/\s+Municipality\s*$/i, "")
    .replace(/\s+County\s*$/i, "")
    .replace(/\s+ili\s*$/i, "")
    .trim();
}

/**
 * UI basligi: TR'de il (Istanbul, Ankara), diger ulkelerde genelde yer adi (sehir kasabasi).
 */
export function headlineCityForMap(detail: PlaceDetail): string {
  const locality = sanitizeAdminSuffix(detail.name);
  const state = detail.state?.trim() ? sanitizeAdminSuffix(detail.state) : "";
  const country = detail.country.toUpperCase();
  if (country === "TR" && state) return state;
  return locality || state;
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number];
  };
  properties: {
    osm_key?: string;
    osm_value?: string;
    name?: string;
    country?: string;
    countrycode?: string;
    city?: string;
    state?: string;
  };
}

interface PhotonResponse {
  features: PhotonFeature[];
}

function normalize(value: string): string {
  let s = value.trim();
  s = s.replace(/\u0130/g, "i").replace(/ı/g, "i");
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  s = s
    .replace(/ğ/g, "g")
    .replace(/Ğ/g, "g")
    .replace(/ş/g, "s")
    .replace(/Ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/Ç/g, "c")
    .replace(/ü/g, "u")
    .replace(/Ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/Ö/g, "o");
  return s.toLowerCase();
}

const SEARCH_CACHE = new Map<string, CitySuggestion[]>();
const SEARCH_CACHE_MAX = 48;

function cacheGet(key: string): CitySuggestion[] | undefined {
  const hit = SEARCH_CACHE.get(key);
  if (!hit) return undefined;
  SEARCH_CACHE.delete(key);
  SEARCH_CACHE.set(key, hit);
  return hit;
}

function cacheSet(key: string, value: CitySuggestion[]) {
  if (SEARCH_CACHE.has(key)) SEARCH_CACHE.delete(key);
  SEARCH_CACHE.set(key, value);
  while (SEARCH_CACHE.size > SEARCH_CACHE_MAX) {
    const oldest = SEARCH_CACHE.keys().next().value;
    if (oldest === undefined) break;
    SEARCH_CACHE.delete(oldest);
  }
}

const DISPLAY_LIMIT = 5;
const POOL_LIMIT = 18;

function buildMatches(data: PhotonResponse, normalizedQuery: string): CitySuggestion[] {
  const seen = new Set<string>();
  const matches: CitySuggestion[] = [];

  for (const feature of data.features) {
    const name = feature.properties.name ?? feature.properties.city;
    if (!name) continue;

    const normalizedName = normalize(name);
    if (!normalizedName.startsWith(normalizedQuery)) continue;

    const country = (feature.properties.countrycode ?? "").toUpperCase();
    const key = `${normalizedName}_${country}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const [lon, lat] = feature.geometry.coordinates;
    matches.push({
      name,
      country,
      state: feature.properties.state,
      lat,
      lon,
    });
  }

  return matches.slice(0, POOL_LIMIT);
}

function getLocalCityMatches(trimmed: string): CitySuggestion[] {
  const n = normalize(trimmed);
  if (!n) return [];

  const candidates = STATIC_CITIES.filter((row) => normalize(row.name).startsWith(n));
  candidates.sort((a, b) => a.name.localeCompare(b.name, "tr"));

  const seen = new Set<string>();
  const out: CitySuggestion[] = [];
  for (const row of candidates) {
    const key = `${normalize(row.name)}_${row.country}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name: row.name,
      country: row.country,
      lat: row.lat,
      lon: row.lon,
      state: row.state,
    });
    if (out.length >= POOL_LIMIT) break;
  }
  return out;
}

/** Aninda: yerel liste (ag yok). */
export function getLocalCitySuggestionsSync(query: string): CitySuggestion[] {
  return getLocalCityMatches(query.trim());
}

function mergeUnique(prefer: CitySuggestion[], extra: CitySuggestion[]): CitySuggestion[] {
  const seen = new Set<string>();
  const out: CitySuggestion[] = [];
  for (const c of [...prefer, ...extra]) {
    const key = `${normalize(c.name)}_${c.country}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length >= POOL_LIMIT) break;
  }
  return out;
}

const MIN_LOCAL_MATCHES_SKIP_REMOTE = 5;

async function fetchPhotonMatches(trimmed: string, normalizedQuery: string, signal?: AbortSignal) {
  const url = new URL(PHOTON_URL);
  url.searchParams.set("q", trimmed);
  url.searchParams.set("limit", "30");
  url.searchParams.append("osm_tag", "place:city");
  url.searchParams.append("osm_tag", "place:town");
  url.searchParams.append("osm_tag", "place:village");

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) return [];
  const data = (await response.json()) as PhotonResponse;
  return buildMatches(data, normalizedQuery);
}

/** Yerel liste yeterliyse Photon cagrilmaz (cok daha hizli). */
export async function searchCitiesPool(query: string, signal?: AbortSignal): Promise<CitySuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 1) return [];

  const cacheKey = normalize(trimmed);
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const local = getLocalCityMatches(trimmed);
  if (local.length >= MIN_LOCAL_MATCHES_SKIP_REMOTE) {
    cacheSet(cacheKey, local);
    return local;
  }

  try {
    const remote = await fetchPhotonMatches(trimmed, cacheKey, signal);
    const merged = mergeUnique(local, remote);
    const result = merged.length > 0 ? merged : local;
    cacheSet(cacheKey, result);
    return result;
  } catch {
    if (local.length > 0) {
      cacheSet(cacheKey, local);
      return local;
    }
    return [];
  }
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<CitySuggestion[]> {
  const pool = await searchCitiesPool(query, signal);
  return pool.slice(0, DISPLAY_LIMIT);
}
