import { getAirQuality } from "../server/air-quality.js";
import { parseCoords, respond } from "../server/http.js";

/** GET /api/air-quality?lat=41.01&lon=28.95 */
export function GET(request: Request): Promise<Response> {
  return respond(1800, async () => {
    const { lat, lon } = parseCoords(request);
    return getAirQuality(lat, lon);
  });
}
