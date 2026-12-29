/** Sunucu ile arayüzün paylaştığı veri sözleşmesi. */
export type WeatherCondition = "clear" | "clouds" | "rain" | "snow" | "thunder" | "mist";

export interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  /** km/sa */
  windSpeed: number;
  condition: WeatherCondition;
  description: string;
  isDay: boolean;
  /** Ölçümün yapıldığı yerin saatiyle, örn. "18:30" */
  observedAt: string;
}

export interface PlaceDetail {
  name: string;
  state?: string;
  /** ISO alpha-2 */
  country: string;
}

export interface CitySuggestion {
  name: string;
  /** ISO alpha-2 */
  country: string;
  state?: string;
  lat: number;
  lon: number;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
