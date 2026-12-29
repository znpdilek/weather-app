import { parseCoords, respond } from "../server/http.js";
import { reverseGeocode } from "../server/photon.js";

/** GET /api/place?lat=41.01&lon=28.95 */
export function GET(request: Request): Promise<Response> {
  return respond(86400, async () => {
    const { lat, lon } = parseCoords(request);
    return reverseGeocode(lat, lon);
  });
}
