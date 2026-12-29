import type { TripRoute } from "../shared/weather.js";
import { ApiError, fetchUpstream } from "./http.js";
import { pickStops, thinLine, timePoints } from "./route-stops.js";

const MAX_DISTANCE_M = 1_500_000;
const MIN_DISTANCE_M = 5_000;
const MAX_SNAP_M = 20_000;

interface Point {
  lat: number;
  lon: number;
}

interface OsrmResponse {
  code: string;
  /** distance: verilen nokta ile bulunan en yakın yol arasındaki metre */
  waypoints?: Array<{ distance: number }>;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: { coordinates: Array<[number, number]> };
    legs: Array<{ annotation: { distance: number[]; duration: number[] } }>;
  }>;
}

function straightDistance(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

const tooLong = () => new ApiError(422, "route_too_long", "Bu yol çok uzun. En fazla 1.500 km hesaplanabiliyor.");
const notFound = () => new ApiError(404, "route_not_found", "Bu iki yer arasında kara yolu bulunamadı.");

/**
 * Araba rotası, FOSSGIS'in OSRM sunucusundan.
 * Kullanım koşulları: en fazla 1 istek/sn, tanımlayıcı User-Agent, kaynak gösterme.
 * https://routing.openstreetmap.de/about.html
 */
export async function getRoute(from: Point, to: Point): Promise<TripRoute> {
  const straight = straightDistance(from, to);
  if (straight < MIN_DISTANCE_M) {
    throw new ApiError(400, "same_place", "Başlangıç ve varış birbirine çok yakın. Farklı iki şehir seç.");
  }
  if (straight > MAX_DISTANCE_M) throw tooLong();

  const url = new URL(
    `https://routing.openstreetmap.de/routed-car/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}`
  );
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("annotations", "duration,distance");

  const { code, routes, waypoints } = await fetchUpstream<OsrmResponse>(url, {
    timeoutMs: 8000,
    retry: false,
    headers: { "User-Agent": "modern-weather-web/1.0" },
    // Yol yoksa OSRM 400 ve "NoRoute" döndürür.
    acceptStatus: [400]
  });
  const route = routes?.[0];
  // OSRM ulaşılamayan bir hedefi en yakın yola taşıyıp başarılı sayabiliyor.
  if (code !== "Ok" || !route || waypoints?.some((point) => point.distance > MAX_SNAP_M)) throw notFound();
  if (route.distance > MAX_DISTANCE_M) throw tooLong();

  const points = timePoints(route.geometry.coordinates, route.legs[0].annotation, route.duration);

  return {
    distance: Math.round(route.distance),
    duration: Math.round(route.duration),
    line: thinLine(points),
    stops: pickStops(points).map((stop) => ({
      lat: Math.round(stop.lat * 100) / 100,
      lon: Math.round(stop.lon * 100) / 100,
      distance: Math.round(stop.distance),
      duration: Math.round(stop.duration)
    }))
  };
}
