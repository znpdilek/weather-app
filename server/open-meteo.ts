import type { CurrentWeather, WeatherCondition } from "../shared/weather.js";
import { fetchUpstream } from "./http.js";

interface OpenMeteoResponse {
  current: {
    /** Yerel saat, örn. "2026-12-29T18:30" */
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    is_day: 0 | 1;
    weather_code: number;
    wind_speed_10m: number;
  };
}

/** WMO hava kodları: https://open-meteo.com/en/docs */
const WMO_CODES: Record<number, [WeatherCondition, string]> = {
  0: ["clear", "Açık"],
  1: ["clear", "Çoğunlukla açık"],
  2: ["clouds", "Parçalı bulutlu"],
  3: ["clouds", "Kapalı"],
  45: ["mist", "Sisli"],
  48: ["mist", "Kırağılı sis"],
  51: ["rain", "Hafif çisenti"],
  53: ["rain", "Çisenti"],
  55: ["rain", "Yoğun çisenti"],
  56: ["rain", "Hafif donan çisenti"],
  57: ["rain", "Donan çisenti"],
  61: ["rain", "Hafif yağmurlu"],
  63: ["rain", "Yağmurlu"],
  65: ["rain", "Kuvvetli yağmurlu"],
  66: ["rain", "Hafif donan yağmur"],
  67: ["rain", "Donan yağmur"],
  71: ["snow", "Hafif kar yağışlı"],
  73: ["snow", "Kar yağışlı"],
  75: ["snow", "Yoğun kar yağışlı"],
  77: ["snow", "Kar taneli"],
  80: ["rain", "Hafif sağanak yağışlı"],
  81: ["rain", "Sağanak yağışlı"],
  82: ["rain", "Kuvvetli sağanak yağışlı"],
  85: ["snow", "Hafif kar sağanağı"],
  86: ["snow", "Kuvvetli kar sağanağı"],
  95: ["thunder", "Gök gürültülü fırtına"],
  96: ["thunder", "Dolulu fırtına"],
  99: ["thunder", "Kuvvetli dolulu fırtına"]
};

export async function getCurrentWeather(lat: number, lon: number): Promise<CurrentWeather> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m"
  );
  url.searchParams.set("timezone", "auto");

  const { current } = await fetchUpstream<OpenMeteoResponse>(url);
  const [condition, description] = WMO_CODES[current.weather_code] ?? ["clouds", "Bilinmiyor"];

  return {
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    humidity: current.relative_humidity_2m,
    windSpeed: Math.round(current.wind_speed_10m),
    condition,
    description,
    isDay: current.is_day === 1,
    observedAt: current.time.slice(11, 16)
  };
}
