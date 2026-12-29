import type { ApiErrorBody } from "../shared/weather.js";

const UPSTREAM_TIMEOUT_MS = 4000;
const RETRY_DELAY_MS = 500;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

/** Koordinatları doğrular. ~1 km'ye yuvarlamak yakın istekleri aynı önbellek kaydında toplar. */
export function parseCoords(request: Request): { lat: number; lon: number } {
  const params = new URL(request.url, "http://localhost").searchParams;
  return {
    lat: parseCoord(params.get("lat"), 90),
    lon: parseCoord(params.get("lon"), 180)
  };
}

/** "41.01,28.95" biçimindeki noktayı doğrular. */
export function parsePoint(raw: string | null): { lat: number; lon: number } {
  const [lat, lon, ...rest] = raw?.split(",") ?? [];
  if (rest.length > 0) throw new ApiError(400, "invalid_coordinates", "Geçerli bir lat,lon değeri gerekli.");
  return { lat: parseCoord(lat ?? null, 90), lon: parseCoord(lon ?? null, 180) };
}

export function parseQuery(request: Request): string {
  const query = new URL(request.url, "http://localhost").searchParams.get("q")?.trim() ?? "";
  if (!query || query.length > 80) {
    throw new ApiError(400, "invalid_query", "1-80 karakterlik bir arama metni gerekli.");
  }
  return query;
}

function parseCoord(raw: string | null, limit: number): number {
  const value = raw?.trim() ? Number(raw) : Number.NaN;
  if (!Number.isFinite(value) || Math.abs(value) > limit) {
    throw new ApiError(400, "invalid_coordinates", "Geçerli bir lat ve lon değeri gerekli.");
  }
  return Math.round(value * 100) / 100;
}

interface UpstreamOptions {
  timeoutMs?: number;
  retry?: boolean;
  headers?: Record<string, string>;
  /** Hata sayılmayıp gövdesi okunacak ek durum kodları */
  acceptStatus?: number[];
}

export async function fetchUpstream<T>(
  url: URL,
  { timeoutMs = UPSTREAM_TIMEOUT_MS, retry = true, headers, acceptStatus = [] }: UpstreamOptions = {}
): Promise<T> {
  const load = () => fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  try {
    let response = await load();
    // Ücretsiz servisler yoğunlukta kısa süreli 429/503 verebiliyor.
    if (retry && (response.status === 429 || response.status >= 500)) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      response = await load();
    }
    if (!response.ok && !acceptStatus.includes(response.status)) throw new Error(`${url.hostname} ${response.status} döndürdü`);
    return (await response.json()) as T;
  } catch (error) {
    console.error("Dış servis hatası:", error);
    throw new ApiError(502, "upstream_error", "Veri kaynağına şu anda ulaşılamıyor. Lütfen tekrar dene.");
  }
}

/** Başarılı yanıtı CDN'de önbelleğe alır, hataları tek biçimde döndürür. */
export async function respond(cacheSeconds: number, load: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await load(), {
      headers: {
        "Cache-Control": `public, max-age=60, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds}`
      }
    });
  } catch (error) {
    const known = error instanceof ApiError;
    if (!known) console.error("Beklenmeyen hata:", error);
    const body: ApiErrorBody = {
      error: known
        ? { code: error.code, message: error.message }
        : { code: "internal_error", message: "Beklenmeyen bir hata oluştu." }
    };
    return Response.json(body, {
      status: known ? error.status : 500,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
