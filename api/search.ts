import { searchCities } from "../server/geocoding.js";
import { parseQuery, respond } from "../server/http.js";

/** GET /api/search?q=izmir */
export function GET(request: Request): Promise<Response> {
  return respond(86400, async () => searchCities(parseQuery(request)));
}
