import type { AirQuality, ApiErrorBody, CitySuggestion, CurrentWeather, Forecast, PlaceDetail, StopWeather, TripRoute } from "@shared/weather";
import { STATIC_CITIES } from "@/data/static-cities";

export type { CitySuggestion };

async function getJson<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${path}?${new URLSearchParams(params)}`, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.", { cause: error });
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(body?.error.message ?? "Veri alınamadı. Lütfen tekrar dene.");
  }
  return (await response.json()) as T;
}

export function fetchWeather(lat: number, lon: number, signal?: AbortSignal): Promise<CurrentWeather> {
  return getJson<CurrentWeather>("/api/weather", { lat: String(lat), lon: String(lon) }, signal);
}

export function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<Forecast> {
  return getJson<Forecast>("/api/forecast", { lat: String(lat), lon: String(lon) }, signal);
}

export function fetchAirQuality(lat: number, lon: number, signal?: AbortSignal): Promise<AirQuality> {
  return getJson<AirQuality>("/api/air-quality", { lat: String(lat), lon: String(lon) }, signal);
}

/** Noktalar "lat,lon" biçimindedir. */
export function fetchRoute(from: string, to: string, signal?: AbortSignal): Promise<TripRoute> {
  return getJson<TripRoute>("/api/route", { from, to }, signal);
}

export function fetchStopsWeather(
  stops: Array<{ lat: number; lon: number }>,
  signal?: AbortSignal
): Promise<StopWeather[]> {
  return getJson<StopWeather[]>(
    "/api/route-weather",
    { stops: stops.map(({ lat, lon }) => `${lat},${lon}`).join(";") },
    signal
  );
}

export function fetchPlace(lat: number, lon: number, signal?: AbortSignal): Promise<PlaceDetail> {
  return getJson<PlaceDetail>("/api/place", { lat: String(lat), lon: String(lon) }, signal);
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

/** Yerel liste yeterliyse sunucuya gidilmez (cok daha hizli). */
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
    const remote = await getJson<CitySuggestion[]>("/api/search", { q: trimmed }, signal);
    const result = mergeUnique(local, remote);
    cacheSet(cacheKey, result);
    return result;
  } catch {
    // Geçici hatayı önbelleğe yazma; sonraki arama yeniden denesin.
    return local;
  }
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<CitySuggestion[]> {
  const pool = await searchCitiesPool(query, signal);
  return pool.slice(0, DISPLAY_LIMIT);
}
