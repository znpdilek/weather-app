import type { StopHour, StopWeather, TripRoute } from "@shared/weather";

const HOUR = 3600;
/** Open-Meteo dönüşümü: 7 cm kar = 10 mm su */
const SNOW_CM_PER_MM = 0.7;

/** 0: uygun, 1: dikkat, 2: zorlu */
export type RiskLevel = 0 | 1 | 2;

export interface Risk {
  level: RiskLevel;
  label: string;
}

/**
 * Bir saatlik havanın sürüşe etkisi.
 * Eşikler: yağmur 2,5 / 7,6 mm/sa, görüş 1000 / 200 m, hamle 50 / 75 km/sa, kar 1 cm/sa.
 */
export function findRisks(hour: StopHour): Risk[] {
  const risks: Risk[] = [];
  const add = (level: RiskLevel, label: string) => risks.push({ level, label });

  // Toplam yağış karı da içerir; buzlanma ve yağmur için yalnızca sıvı kısmı sayılır.
  const rain = hour.precipitation - hour.snowfall / SNOW_CM_PER_MM;

  if (hour.condition === "thunder") add(1, "Fırtına");

  if (hour.snowfall >= 1) add(2, "Yoğun kar");
  else if (hour.snowfall >= 0.1 || hour.condition === "snow") add(1, "Kar");

  if (hour.freezingRain) add(2, "Donan yağmur");
  else if (hour.temperature <= 1 && rain >= 0.1) add(2, "Buzlanma riski");
  else if (rain >= 7.6) add(2, "Şiddetli yağmur");
  else if (rain >= 2.5) add(1, "Kuvvetli yağmur");

  if (hour.visibility !== null) {
    if (hour.visibility < 200) add(2, "Yoğun sis");
    else if (hour.visibility < 1000) add(1, "Düşük görüş");
  }

  if (hour.gusts !== null) {
    if (hour.gusts >= 75) add(2, "Fırtınamsı rüzgâr");
    else if (hour.gusts >= 50) add(1, "Kuvvetli rüzgâr");
  }

  return risks.sort((a, b) => b.level - a.level);
}

export interface StopForecast {
  /** Varış, Unix saniye */
  arrivesAt: number;
  hour: StopHour;
  risks: Risk[];
  level: RiskLevel;
}

export interface TripForecast {
  departsAt: number;
  stops: StopForecast[];
  level: RiskLevel;
  /** Riskli (dikkat veya zorlu) durak sayısı */
  riskyStops: number;
}

/** Her durağa varış saatindeki hava. Tahmin aralığı yolculuğun tamamını kapsamıyorsa null. */
export function forecastTrip(route: TripRoute, weather: StopWeather[], departsAt: number): TripForecast | null {
  const stops: StopForecast[] = [];
  for (const [i, stop] of route.stops.entries()) {
    const arrivesAt = departsAt + stop.duration;
    const { startsAt, hours } = weather[i];
    // Yağış ve hamle önceki saati kapsar; bu yüzden varıştan sonraki ilk saat kaydı kullanılır.
    const index = Math.ceil((arrivesAt - startsAt) / HOUR);
    const hour = index >= 0 ? hours[index] : undefined;
    if (!hour || hour.temperature === null) return null;
    const risks = findRisks(hour);
    stops.push({ arrivesAt, hour, risks, level: risks[0]?.level ?? 0 });
  }
  return {
    departsAt,
    stops,
    level: Math.max(...stops.map((stop) => stop.level)) as RiskLevel,
    riskyStops: stops.filter((stop) => stop.level > 0).length
  };
}

const OFFSETS_H = [-3, 0, 3, 6, 9];

/** Seçilen saat ile çevresindeki çıkış saatleri; seçilebilir aralığın dışındakiler ve tahmini olmayanlar atlanır. */
export function compareDepartures(
  route: TripRoute,
  weather: StopWeather[],
  departsAt: number,
  earliest: number,
  latest: number
): TripForecast[] {
  return OFFSETS_H.map((offset) => departsAt + offset * HOUR)
    .filter((time) => time >= earliest && time <= latest)
    .map((time) => forecastTrip(route, weather, time))
    .filter((trip): trip is TripForecast => trip !== null);
}

/** Seçilenden belirgin biçimde iyi bir saat varsa onu döndürür: düzeyi düşük ya da en az iki riskli durağı az. */
export function suggestDeparture(trips: TripForecast[], selected: TripForecast): TripForecast | null {
  const better = trips.filter(
    (trip) =>
      trip.level < selected.level ||
      (trip.level === selected.level && trip.riskyStops <= selected.riskyStops - 2)
  );
  better.sort(
    (a, b) =>
      a.level - b.level ||
      a.riskyStops - b.riskyStops ||
      Math.abs(a.departsAt - selected.departsAt) - Math.abs(b.departsAt - selected.departsAt)
  );
  return better[0] ?? null;
}

/** "2026-12-30T08:00" yerel saatini, yerin UTC farkıyla Unix saniyeye çevirir. */
export function localToUnix(local: string, utcOffset: number): number {
  return Date.parse(`${local}:00Z`) / 1000 - utcOffset;
}

/** Unix saniyeyi yerin yerel saatine çevirir: "2026-12-30T08:00" */
export function unixToLocal(time: number, utcOffset: number): string {
  return new Date((time + utcOffset) * 1000).toISOString().slice(0, 16);
}
