export const MAX_STOPS = 16;
const MIN_STOPS = 3;
const STOP_INTERVAL_S = 45 * 60;
const MAX_LINE_POINTS = 400;

export interface TimedPoint {
  lat: number;
  lon: number;
  distance: number;
  duration: number;
}

/** Yol çizgisinin her noktasına başlangıçtan itibaren geçen mesafe ve süreyi ekler. */
export function timePoints(
  coordinates: Array<[lon: number, lat: number]>,
  segments: { distance: number[]; duration: number[] },
  totalDuration: number
): TimedPoint[] {
  // Kavşak beklemeleri parçalarda yoktur; farkı süreye orantılı dağıtırız.
  const sum = segments.duration.reduce((a, b) => a + b, 0);
  const scale = sum > 0 ? totalDuration / sum : 1;
  let distance = 0;
  let duration = 0;
  return coordinates.map(([lon, lat], i) => {
    if (i > 0) {
      distance += segments.distance[i - 1] ?? 0;
      duration += (segments.duration[i - 1] ?? 0) * scale;
    }
    return { lat, lon, distance, duration };
  });
}

/** Zamana göre eşit aralıklı duraklar; ilk ve son nokta her zaman dahildir. */
export function pickStops(points: TimedPoint[]): TimedPoint[] {
  const total = points[points.length - 1].duration;
  const count = Math.min(MAX_STOPS, Math.max(MIN_STOPS, Math.ceil(total / STOP_INTERVAL_S) + 1));
  return Array.from({ length: count }, (_, k) => {
    if (k === count - 1) return points[points.length - 1];
    const target = (total * k) / (count - 1);
    const next = Math.max(1, points.findIndex((point) => point.duration >= target));
    const a = points[next - 1];
    const b = points[next];
    // Feribot gibi uzun parçalarda nokta çizginin ortasına düşebilir.
    const ratio = b.duration > a.duration ? (target - a.duration) / (b.duration - a.duration) : 0;
    const mix = (from: number, to: number) => from + (to - from) * ratio;
    return {
      lat: mix(a.lat, b.lat),
      lon: mix(a.lon, b.lon),
      distance: mix(a.distance, b.distance),
      duration: target
    };
  });
}

/** Harita çizgisini sadeleştirir; uçlar korunur. */
export function thinLine(points: TimedPoint[]): Array<[number, number]> {
  const step = Math.ceil(points.length / MAX_LINE_POINTS);
  return points
    .filter((_, i) => i % step === 0 || i === points.length - 1)
    .map(({ lat, lon }) => [Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4]);
}
