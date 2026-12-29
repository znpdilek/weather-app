import { ApiError, parsePoint, respond } from "../server/http.js";
import { getStopsWeather } from "../server/open-meteo.js";
import { MAX_STOPS } from "../server/route-stops.js";

/** GET /api/route-weather?stops=41,39.72;40.46,39.48 */
export function GET(request: Request): Promise<Response> {
  return respond(900, async () => {
    const stops = new URL(request.url, "http://localhost").searchParams.get("stops")?.split(";") ?? [];
    if (stops.length < 2 || stops.length > MAX_STOPS) {
      throw new ApiError(400, "invalid_stops", `2-${MAX_STOPS} arası durak gerekli.`);
    }
    return getStopsWeather(stops.map(parsePoint));
  });
}
