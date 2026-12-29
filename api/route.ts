import { parsePoint, respond } from "../server/http.js";
import { getRoute } from "../server/route.js";

/** GET /api/route?from=41,39.72&to=39.9,41.27 */
export function GET(request: Request): Promise<Response> {
  return respond(86400, async () => {
    const params = new URL(request.url, "http://localhost").searchParams;
    return getRoute(parsePoint(params.get("from")), parsePoint(params.get("to")));
  });
}
