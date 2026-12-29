/** Sunucu ile arayüzün paylaştığı veri sözleşmesi. */
export type WeatherCondition = "clear" | "clouds" | "rain" | "snow" | "thunder" | "mist";

/** Sıcaklıklar her yerde ondalıklı °C; birim seçimi ve yuvarlama arayüzde yapılır. */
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

export interface HourlyForecast {
  /** Yerin kendi saatiyle, örn. "2026-12-29T18:00" */
  time: string;
  temperature: number;
  /** 0-100; sağlayıcı vermezse null */
  precipitationChance: number | null;
  condition: WeatherCondition;
  description: string;
  isDay: boolean;
}

export interface DailyForecast {
  /** Örn. "2026-12-29" */
  date: string;
  min: number;
  max: number;
  precipitationChance: number | null;
  uvMax: number | null;
  condition: WeatherCondition;
  description: string;
}

export interface Forecast {
  hourly: HourlyForecast[];
  daily: DailyForecast[];
}

export interface AirQuality {
  /** Avrupa Hava Kalitesi İndeksi */
  index: number;
  /** µg/m³ */
  pm25: number | null;
  /** µg/m³ */
  pm10: number | null;
}

export interface RouteStop {
  lat: number;
  lon: number;
  /** Başlangıçtan buraya, metre */
  distance: number;
  /** Başlangıçtan buraya, saniye (trafiksiz) */
  duration: number;
}

export interface TripRoute {
  distance: number;
  duration: number;
  /** Haritada çizilecek [lat, lon] noktaları */
  line: Array<[number, number]>;
  stops: RouteStop[];
}

/** Toplamlar ve en yüksek değerler, önceki bir saati kapsar. */
export interface StopHour {
  temperature: number;
  /** mm */
  precipitation: number;
  /** cm */
  snowfall: number;
  /** km/sa */
  gusts: number | null;
  /** metre */
  visibility: number | null;
  freezingRain: boolean;
  condition: WeatherCondition;
  description: string;
  isDay: boolean;
}

export interface StopWeather {
  /** Yerin UTC farkı, saniye */
  utcOffset: number;
  /** İlk saatin Unix zamanı, saniye */
  startsAt: number;
  hours: StopHour[];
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
