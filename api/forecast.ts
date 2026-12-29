import { parseCoords, respond } from "../server/http.js";
import { getForecast } from "../server/open-meteo.js";

/** GET /api/forecast?lat=41.01&lon=28.95 */
export function GET(request: Request): Promise<Response> {
  return respond(900, async () => {
    const { lat, lon } = parseCoords(request);
    return getForecast(lat, lon);
  });
}
