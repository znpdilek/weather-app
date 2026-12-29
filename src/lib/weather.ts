import type { CurrentWeather, WeatherCondition } from "@shared/weather";

export interface WeatherData extends CurrentWeather {
  city: string;
  country: string;
}

export function getWeatherImage(condition: WeatherCondition = "clouds"): string {
  return `/backgrounds/${condition}.webp`;
}
