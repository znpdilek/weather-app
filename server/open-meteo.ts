import type { CurrentWeather, Forecast, StopWeather, WeatherCondition } from "../shared/weather.js";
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

const FREEZING_CODES = new Set([56, 57, 66, 67]);

function describeWeather(code: number): { condition: WeatherCondition; description: string } {
  const [condition, description] = WMO_CODES[code] ?? ["clouds", "Bilinmiyor"];
  return { condition, description };
}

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

  return {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    windSpeed: Math.round(current.wind_speed_10m),
    ...describeWeather(current.weather_code),
    isDay: current.is_day === 1,
    observedAt: current.time.slice(11, 16)
  };
}

interface OpenMeteoStopResponse {
  utc_offset_seconds: number;
  hourly: {
    /** Unix saniye */
    time: number[];
    temperature_2m: number[];
    precipitation: number[];
    snowfall: number[];
    weather_code: number[];
    wind_gusts_10m: Array<number | null>;
    visibility: Array<number | null>;
    is_day: Array<0 | 1>;
  };
}

const STOP_HOURS = 96;

/** Birden çok noktanın içinde bulunulan saatten başlayan saatlik havası, tek istekte. */
export async function getStopsWeather(points: Array<{ lat: number; lon: number }>): Promise<StopWeather[]> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", points.map((point) => point.lat).join());
  url.searchParams.set("longitude", points.map((point) => point.lon).join());
  url.searchParams.set(
    "hourly",
    "temperature_2m,precipitation,snowfall,weather_code,wind_gusts_10m,visibility,is_day"
  );
  url.searchParams.set("forecast_hours", String(STOP_HOURS));
  url.searchParams.set("timeformat", "unixtime");
  url.searchParams.set("timezone", "auto");

  const locations = await fetchUpstream<OpenMeteoStopResponse[]>(url, { timeoutMs: 8000 });

  return locations.map(({ utc_offset_seconds, hourly }) => ({
    utcOffset: utc_offset_seconds,
    startsAt: hourly.time[0],
    hours: hourly.time.map((_, i) => ({
      temperature: hourly.temperature_2m[i],
      precipitation: hourly.precipitation[i],
      snowfall: hourly.snowfall[i],
      gusts: hourly.wind_gusts_10m[i],
      visibility: hourly.visibility[i],
      freezingRain: FREEZING_CODES.has(hourly.weather_code[i]),
      isDay: hourly.is_day[i] === 1,
      ...describeWeather(hourly.weather_code[i])
    }))
  }));
}

interface OpenMeteoForecastResponse {
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: Array<number | null>;
    weather_code: number[];
    is_day: Array<0 | 1>;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: Array<number | null>;
    uv_index_max: Array<number | null>;
  };
}

/** İçinde bulunulan saatten başlayarak 24 saat ve bugünden başlayarak 7 gün. */
export async function getForecast(lat: number, lon: number): Promise<Forecast> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("hourly", "temperature_2m,precipitation_probability,weather_code,is_day");
  url.searchParams.set("forecast_hours", "24");
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max"
  );
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", "auto");

  const { hourly, daily } = await fetchUpstream<OpenMeteoForecastResponse>(url);

  return {
    hourly: hourly.time.map((time, i) => ({
      time,
      temperature: hourly.temperature_2m[i],
      precipitationChance: hourly.precipitation_probability[i],
      isDay: hourly.is_day[i] === 1,
      ...describeWeather(hourly.weather_code[i])
    })),
    daily: daily.time.map((date, i) => ({
      date,
      min: daily.temperature_2m_min[i],
      max: daily.temperature_2m_max[i],
      precipitationChance: daily.precipitation_probability_max[i],
      uvMax: daily.uv_index_max[i],
      ...describeWeather(daily.weather_code[i])
    }))
  };
}
