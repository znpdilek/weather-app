import { useCallback, useEffect, useRef, useState } from "react";
import { CloudSun } from "lucide-react";
import { SearchForm } from "@/components/search-form";
import { WeatherCard } from "@/components/weather-card";
import { StatusState } from "@/components/status-state";
import { BackgroundShell } from "@/components/background-shell";
import { fetchWeather, type CitySuggestion } from "@/lib/api";
import type { WeatherData } from "@/lib/weather";

const DEFAULT_CITY: CitySuggestion = { name: "İstanbul", country: "TR", lat: 41.01, lon: 28.95 };

export function HomePage() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const loadCity = useCallback(async (city: CitySuggestion) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeather(city.lat, city.lon, controller.signal);
      if (controller.signal.aborted) return;
      setWeather({ ...data, city: city.name, country: city.country });
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
      setWeather(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCity(DEFAULT_CITY);
    return () => requestRef.current?.abort();
  }, [loadCity]);

  return (
    <BackgroundShell condition={weather?.condition}>
      <header className="mb-8 flex w-full max-w-xl flex-col items-start gap-2">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-border/70 bg-card/80 p-2">
            <CloudSun className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Modern Weather App</h1>
            <p className="text-sm text-muted-foreground">Şehir bazlı anlık hava durumu takip uygulaması</p>
          </div>
        </div>
      </header>

      <SearchForm onSelectCity={loadCity} loading={loading} />

      <main className="mt-6 flex w-full justify-center">
        {loading && <StatusState type="loading" />}
        {!loading && error && <StatusState type="error" message={error} />}
        {!loading && weather && <WeatherCard data={weather} />}
      </main>

      <footer className="mt-auto pt-10 text-xs text-muted-foreground">
        Hava verisi:{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-foreground">
          Open-Meteo
        </a>
      </footer>
    </BackgroundShell>
  );
}
