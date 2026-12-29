import { describe, expect, it } from "vitest";
import type { StopHour, StopWeather, TripRoute } from "@shared/weather";
import { compareDepartures, findRisks, forecastTrip, localToUnix, suggestDeparture, unixToLocal } from "./trip";

const calm: StopHour = {
  temperature: 12,
  precipitation: 0,
  snowfall: 0,
  gusts: 15,
  visibility: 20000,
  freezingRain: false,
  condition: "clear",
  description: "Açık",
  isDay: true
};
const labels = (hour: Partial<StopHour>) => findRisks({ ...calm, ...hour }).map((risk) => risk.label);

describe("findRisks", () => {
  it("sakin havada risk bulmaz", () => expect(labels({})).toEqual([]));

  it("yağış olmasa da sisi yakalar", () => {
    expect(labels({ visibility: 160 })).toEqual(["Yoğun sis"]);
    expect(labels({ visibility: 200 })).toEqual(["Düşük görüş"]);
    expect(labels({ visibility: 1000 })).toEqual([]);
  });

  it("sıfır derece çevresindeki yağışta buzlanma uyarısı verir", () => {
    expect(labels({ temperature: 1, precipitation: 0.2 })).toEqual(["Buzlanma riski"]);
    expect(labels({ temperature: 1.1, precipitation: 0.2 })).toEqual([]);
    expect(labels({ temperature: -5 })).toEqual([]);
  });

  it("kuru karı ayrıca buzlanma saymaz", () => {
    const snow = { temperature: -2, condition: "snow" } as const;
    expect(labels({ ...snow, snowfall: 0.35, precipitation: 0.5 })).toEqual(["Kar"]);
    expect(labels({ ...snow, snowfall: 0.35, precipitation: 1 })).toEqual(["Buzlanma riski", "Kar"]);
  });

  it("en ağır riski başa koyar", () => {
    expect(labels({ gusts: 55, snowfall: 1.4, precipitation: 2, temperature: 3, condition: "snow" })).toEqual([
      "Yoğun kar",
      "Kuvvetli rüzgâr"
    ]);
  });

  it("yağmur ve rüzgâr eşiklerini uygular", () => {
    expect(labels({ precipitation: 2.5 })).toEqual(["Kuvvetli yağmur"]);
    expect(labels({ precipitation: 7.6 })).toEqual(["Şiddetli yağmur"]);
    expect(labels({ gusts: 75 })).toEqual(["Fırtınamsı rüzgâr"]);
  });

  it("sağlayıcının vermediği değerleri risk saymaz", () =>
    expect(labels({ visibility: null, gusts: null })).toEqual([]));
});

const START = 1_800_000_000;
const HOUR = 3600;
const route: TripRoute = {
  distance: 200_000,
  duration: 2 * HOUR,
  line: [],
  stops: [0, 1, 2].map((h) => ({ lat: 0, lon: 0, distance: h * 100_000, duration: h * HOUR }))
};
/** Her durak için, verilen saatlerde sis olan 12 saatlik hava. */
const weatherWithFog = (...fog: number[][]): StopWeather[] =>
  fog.map((foggy) => ({
    utcOffset: 0,
    startsAt: START,
    hours: Array.from({ length: 12 }, (_, i) => ({ ...calm, visibility: foggy.includes(i) ? 100 : 20000 }))
  }));

describe("forecastTrip", () => {
  it("her durakta varış saatinin havasını kullanır", () => {
    const trip = forecastTrip(route, weatherWithFog([1], [1], [2]), START);
    expect(trip?.stops.map((stop) => stop.level)).toEqual([0, 2, 2]);
    expect(trip).toMatchObject({ level: 2, riskyStops: 2 });
  });

  it("tahmin yolculuğun sonuna yetmiyorsa ya da çıkış geçmişteyse null döner", () => {
    const weather = weatherWithFog([], [], []);
    expect(forecastTrip(route, weather, START + 9 * HOUR)).not.toBeNull();
    expect(forecastTrip(route, weather, START + 10 * HOUR)).toBeNull();
    expect(forecastTrip(route, weather, START - HOUR)).toBeNull();
  });
});

describe("çıkış saati önerisi", () => {
  const suggest = (weather: StopWeather[], departure = START) => {
    const trips = compareDepartures(route, weather, departure, START, START + 24 * HOUR);
    const selected = trips.find((trip) => trip.departsAt === departure)!;
    return suggestDeparture(trips, selected)?.departsAt ?? null;
  };

  it("riski düşük olan en yakın saati önerir", () =>
    expect(suggest(weatherWithFog([0], [], []))).toBe(START + 3 * HOUR));

  it("seçilen saat zaten uygunsa öneri yapmaz", () => expect(suggest(weatherWithFog([], [], []))).toBeNull());

  it("fark önemsizse öneri yapmaz", () => {
    const always = Array.from({ length: 12 }, (_, i) => i);
    expect(suggest(weatherWithFog(always, [1], []))).toBeNull();
  });

  it("seçilebilir aralığın dışındaki saatleri karşılaştırmaz", () => {
    const trips = compareDepartures(route, weatherWithFog([], [], []), START + HOUR, START, START + 5 * HOUR);
    expect(trips.map((trip) => (trip.departsAt - START) / HOUR)).toEqual([1, 4]);
  });
});

it("yerel saat ile Unix zamanını iki yönde çevirir", () => {
  const time = localToUnix("2026-12-30T01:00", 3 * HOUR);
  expect(new Date(time * 1000).toISOString()).toBe("2026-12-29T22:00:00.000Z");
  expect(unixToLocal(time, 3 * HOUR)).toBe("2026-12-30T01:00");
});
