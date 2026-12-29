export interface TripPoint {
  name: string;
  lat: number;
  lon: number;
}

/** Adresteki "41.00,39.72,Trabzon" değerini okur; bozuksa null. */
export function parseTripPoint(raw: string | null): TripPoint | null {
  const match = /^(-?[\d.]+),(-?[\d.]+),(.{1,80})$/.exec(raw ?? "");
  if (!match) return null;
  const [lat, lon] = [Number(match[1]), Number(match[2])];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, name: match[3] } : null;
}

export function formatTripPoint({ lat, lon, name }: TripPoint): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)},${name}`;
}
