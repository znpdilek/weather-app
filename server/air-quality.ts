import type { AirQuality } from "../shared/weather.js";
import { ApiError, fetchUpstream } from "./http.js";

interface AirQualityResponse {
  current: { european_aqi: number | null; pm2_5: number | null; pm10: number | null };
}

export async function getAirQuality(lat: number, lon: number): Promise<AirQuality> {
  const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("current", "european_aqi,pm2_5,pm10");

  const { current } = await fetchUpstream<AirQualityResponse>(url);
  if (current.european_aqi === null) {
    throw new ApiError(404, "air_quality_not_found", "Bu nokta için hava kalitesi verisi yok.");
  }
  return { index: Math.round(current.european_aqi), pm25: current.pm2_5, pm10: current.pm10 };
}
