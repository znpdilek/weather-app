import { Suspense, lazy } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskBadge } from "@/components/risk-badge";
import { WeatherIcon } from "@/components/weather-icon";
import { useUnit } from "@/contexts/unit-context";
import type { TripData } from "@/hooks/use-trip";
import { weekdayName } from "@/lib/dates";
import { compareDepartures, suggestDeparture, unixToLocal, type TripForecast } from "@/lib/trip";
import { cn } from "@/lib/utils";

const RouteMap = lazy(() => import("@/components/route-map"));

interface TripResultProps {
  data: TripData;
  /** Durak adları; henüz gelmeyen veya bulunamayan boştur */
  names: Array<string | null | undefined>;
  /** Unix saniye */
  departsAt: number;
  /** Seçilebilir ilk ve son çıkış, Unix saniye */
  earliest: number;
  latest: number;
  onSelectDeparture: (time: number) => void;
}

function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return [hours > 0 && `${hours} sa`, minutes % 60 > 0 && `${minutes % 60} dk`].filter(Boolean).join(" ");
}

const kilometers = (meters: number) => `${Math.round(meters / 1000).toLocaleString("tr-TR")} km`;

export function TripResult({ data, names, departsAt, earliest, latest, onSelectDeparture }: TripResultProps) {
  const { format } = useUnit();
  const { route, weather } = data;
  const trips = compareDepartures(route, weather, departsAt, earliest, latest);
  const selected = trips.find((trip) => trip.departsAt === departsAt);

  if (!selected) {
    return (
      <p role="alert" className="text-sm text-rose-300">
        Bu çıkış saati için hava tahmini yok. Daha yakın bir saat seç.
      </p>
    );
  }

  const suggestion = suggestDeparture(trips, selected);
  const originOffset = weather[0].utcOffset;
  /** Seçilen çıkışla aynı gün değilse gün adını da yazar. */
  const clock = (time: number, offset: number) => {
    const local = unixToLocal(time, offset);
    const sameDay = local.slice(0, 10) === unixToLocal(departsAt, originOffset).slice(0, 10);
    return sameDay ? local.slice(11) : `${weekdayName(local)} ${local.slice(11)}`;
  };
  const stopName = (i: number) => names[i] ?? `${Math.round(route.stops[i].distance / 1000)}. km`;

  return (
    <>
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle className="text-lg">{headline(selected, suggestion, (time) => clock(time, originOffset))}</CardTitle>
          <CardDescription>
            {suggestion
              ? `Riskli durak sayısı: ${selected.riskyStops} → ${suggestion.riskyStops} (toplam ${selected.stops.length} durak)`
              : selected.riskyStops > 0
                ? `${selected.stops.length} duraktan ${selected.riskyStops} tanesi riskli. Yakın saatlerde belirgin bir fark yok.`
                : "Yol boyunca belirgin bir hava riski görünmüyor."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div role="group" aria-label="Çıkış saatlerini karşılaştır" className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2">
            {trips.map((trip) => {
              const isSelected = trip === selected;
              return (
                <button
                  key={trip.departsAt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectDeparture(trip.departsAt)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected ? "border-primary bg-secondary" : "border-border/70 bg-secondary/40 hover:bg-secondary"
                  )}
                >
                  <span className="text-sm font-semibold">{clock(trip.departsAt, originOffset)}</span>
                  <RiskBadge level={trip.level} />
                  {trip === suggestion && <span className="text-xs text-muted-foreground">Önerilen</span>}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle className="text-lg">Yol boyunca hava</CardTitle>
          <CardDescription>
            {kilometers(route.distance)} · yaklaşık {formatDuration(route.duration)} (trafik ve molalar hariç)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Suspense fallback={<div className="h-72 rounded-lg bg-secondary/50" />}>
            <RouteMap
              line={route.line}
              stops={selected.stops.map((stop, i) => ({
                lat: route.stops[i].lat,
                lon: route.stops[i].lon,
                level: stop.level,
                label: `${clock(stop.arrivesAt, weather[i].utcOffset)} ${stopName(i)}: ${stop.hour.description}, ${format(stop.hour.temperature)}`
              }))}
            />
          </Suspense>
          <ol className="divide-y divide-border/60">
            {selected.stops.map((stop, i) => (
              <li key={i} className="flex items-center gap-3 py-3">
                <span className="w-14 shrink-0 text-sm font-semibold">{clock(stop.arrivesAt, weather[i].utcOffset)}</span>
                <WeatherIcon
                  condition={stop.hour.condition}
                  description={stop.hour.description}
                  isDay={stop.hour.isDay}
                  className="h-5 w-5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{stopName(i)}</p>
                  <p className="text-xs text-muted-foreground">{stop.hour.description}</p>
                  {stop.risks.length > 0 && (
                    <p className="mt-1 flex flex-wrap gap-x-3">
                      {stop.risks.map((risk) => (
                        <RiskBadge key={risk.label} level={risk.level} label={risk.label} />
                      ))}
                    </p>
                  )}
                </div>
                <span className="text-sm font-semibold">{format(stop.hour.temperature)}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">
            Saatler her durağın yerel saatidir. Bu bir tahmindir; yola çıkmadan önce resmi uyarıları ve yol durumunu
            kontrol et.
          </p>
        </CardContent>
      </Card>
    </>
  );
}

function headline(selected: TripForecast, suggestion: TripForecast | null, clock: (time: number) => string): string {
  if (suggestion) return `Daha uygun görünen çıkış: ${clock(suggestion.departsAt)}`;
  if (selected.level === 0) return "Seçtiğin saat uygun görünüyor";
  return selected.level === 1 ? "Yolda dikkat gerektiren hava var" : "Yolda zorlu hava bekleniyor";
}
