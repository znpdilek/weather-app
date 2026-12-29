import { useEffect, useState } from "react";
import { fetchPlace, fetchRoute, fetchStopsWeather } from "@/lib/api";
import type { StopWeather, TripRoute } from "@shared/weather";

export interface TripPoint {
  name: string;
  lat: number;
  lon: number;
}

export interface TripData {
  route: TripRoute;
  weather: StopWeather[];
}

export function useTrip(from: TripPoint | null, to: TripPoint | null) {
  const [data, setData] = useState<TripData | null>(null);
  const [names, setNames] = useState<Array<string | null>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromKey = from && `${from.lat},${from.lon}`;
  const toKey = to && `${to.lat},${to.lon}`;

  useEffect(() => {
    setData(null);
    setNames([]);
    setError(null);
    setLoading(false);
    if (!fromKey || !toKey) return;

    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      setLoading(true);
      let route: TripRoute;
      try {
        route = await fetchRoute(fromKey, toKey, signal);
        const weather = await fetchStopsWeather(route.stops, signal);
        if (signal.aborted) return;
        setData({ route, weather });
      } catch (err) {
        if (!signal.aborted) setError(err instanceof Error ? err.message : "Yol hesaplanamadı.");
        return;
      } finally {
        if (!signal.aborted) setLoading(false);
      }

      // Adlar tek tek dolar: yedek yer adı servisi saniyede tek isteğe izin veriyor.
      for (let i = 1; i < route.stops.length - 1; i++) {
        const { lat, lon } = route.stops[i];
        const place = await fetchPlace(lat, lon, signal).catch(() => null);
        if (signal.aborted) return;
        setNames((current) => {
          const next = [...current];
          next[i] = place?.name ?? null;
          return next;
        });
      }
    };
    void load();
    return () => controller.abort();
  }, [fromKey, toKey]);

  return { data, names, loading, error };
}
