import { useCallback, useEffect, useRef, useState } from "react";
import { CloudSun, Loader2, LocateFixed } from "lucide-react";
import { SearchForm } from "@/components/search-form";
import { WeatherCard } from "@/components/weather-card";
import { StatusState } from "@/components/status-state";
import { BackgroundShell } from "@/components/background-shell";
import { HourlyForecastCard } from "@/components/hourly-forecast-card";
import { DailyForecastCard } from "@/components/daily-forecast-card";
import { AirCard } from "@/components/air-card";
import { FavoriteButton } from "@/components/favorite-button";
import { FavoritesBar } from "@/components/favorites-bar";
import { useFavorites } from "@/hooks/use-favorites";
import { supabase } from "@/lib/supabase";
import { TripPromo } from "@/components/trip-promo";
import { Button } from "@/components/ui/button";
import { findCurrentCity } from "@/lib/location";
import { fetchAirQuality, fetchForecast, fetchWeather, type CitySuggestion } from "@/lib/api";
import type { WeatherData } from "@/lib/weather";
import type { AirQuality, Forecast } from "@shared/weather";

const DEFAULT_CITY: CitySuggestion = { name: "İstanbul", country: "TR", lat: 41.01, lon: 28.95 };

export function HomePage() {
  const [city, setCity] = useState<CitySuggestion>(DEFAULT_CITY);
  const favorites = useFavorites();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<Forecast | "error" | null>(null);
  /** undefined: yükleniyor, null: alınamadı */
  const [air, setAir] = useState<AirQuality | null | undefined>(undefined);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [searchKey, setSearchKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const loadCity = useCallback(async (city: CitySuggestion) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setCity(city);
    setLoading(true);
    setError(null);
    setForecast(null);
    setAir(undefined);
    setLocationError(null);

    // Tahmin veya hava kalitesi gelmezse anlık hava yine gösterilsin.
    fetchForecast(city.lat, city.lon, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setForecast(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setForecast("error");
      });
    fetchAirQuality(city.lat, city.lon, controller.signal)
      .catch(() => null)
      .then((data) => {
        if (!controller.signal.aborted) setAir(data);
      });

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

  const handleLocate = async () => {
    const requestAtStart = requestRef.current;
    setLocating(true);
    setLocationError(null);
    try {
      const city = await findCurrentCity();
      // Beklerken başka bir şehir seçildiyse onun üzerine yazma.
      if (requestRef.current === requestAtStart) {
        setSearchKey((key) => key + 1);
        void loadCity(city);
      }
    } catch (err) {
      if (requestRef.current === requestAtStart) {
        setLocationError(err instanceof Error ? err.message : "Konumun bulunamadı.");
      }
    }
    setLocating(false);
  };

  return (
    <BackgroundShell condition={weather?.condition}>
      <header className="mb-8 flex w-full max-w-xl flex-col items-start gap-2">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-border/70 bg-card/80 p-2">
            <CloudSun className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Rotahava</h1>
            <p className="text-sm text-muted-foreground">Şehrinin ve yolunun hava durumu</p>
          </div>
        </div>
      </header>

      <div className="flex w-full max-w-xl gap-2">
        <SearchForm key={searchKey} onSelectCity={loadCity} loading={loading} />
        <Button
          type="button"
          variant="secondary"
          onClick={() => void handleLocate()}
          disabled={locating || loading}
          aria-label="Konumumu kullan"
          title="Konumumu kullan"
          className="h-12 w-12 shrink-0 px-0"
        >
          {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
        </Button>
      </div>
      {locationError && (
        <p role="alert" className="mt-2 w-full max-w-xl text-sm text-rose-300">
          {locationError}
        </p>
      )}

      {favorites.favorites.length > 0 && (
        <FavoritesBar
          favorites={favorites.favorites}
          current={city}
          onSelect={(favorite) => {
            setSearchKey((key) => key + 1);
            void loadCity(favorite);
          }}
        />
      )}
      {favorites.error && (
        <p role="alert" className="mt-2 w-full max-w-xl text-sm text-rose-300">
          {favorites.error}
        </p>
      )}

      <main className="mt-6 flex w-full flex-col items-center gap-4">
        {loading && <StatusState type="loading" />}
        {!loading && error && <StatusState type="error" message={error} />}
        {!loading && weather && (
          <>
            <WeatherCard
              data={weather}
              action={
                supabase && (
                  <FavoriteButton
                    signedIn={favorites.signedIn}
                    active={favorites.isFavorite(city)}
                    disabled={!favorites.ready || favorites.saving}
                    onToggle={() => void favorites.toggle(city)}
                  />
                )
              }
            />
            <TripPromo from={city} />
            {forecast === null && <p className="text-sm text-muted-foreground">Tahmin yükleniyor...</p>}
            {forecast === "error" && (
              <p className="text-sm text-muted-foreground">Tahmin şu anda alınamadı. Lütfen daha sonra tekrar dene.</p>
            )}
            {forecast !== null && forecast !== "error" && (
              <>
                <HourlyForecastCard hours={forecast.hourly} />
                <DailyForecastCard days={forecast.daily} />
              </>
            )}
            {forecast !== null && air !== undefined && (
              <AirCard air={air} uvMax={forecast === "error" ? null : forecast.daily[0]?.uvMax ?? null} />
            )}
          </>
        )}
      </main>

      <footer className="mt-auto pt-10 text-xs text-muted-foreground">
        Hava verisi:{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-foreground">
          Open-Meteo
        </a>
        {" · "}Hava kalitesi:{" "}
        <a
          href="https://atmosphere.copernicus.eu/"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-foreground"
        >
          CAMS
        </a>
      </footer>
    </BackgroundShell>
  );
}
