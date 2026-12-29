import { parseCoords, respond } from "../server/http.js";
import { getCurrentWeather } from "../server/open-meteo.js";

/** GET /api/weather?lat=41.01&lon=28.95 */
export function GET(request: Request): Promise<Response> {
  return respond(600, async () => {
    const { lat, lon } = parseCoords(request);
    return getCurrentWeather(lat, lon);
  });
}
