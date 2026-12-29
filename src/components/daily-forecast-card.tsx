import { Droplets } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WeatherIcon } from "@/components/weather-icon";
import { useUnit } from "@/contexts/unit-context";
import { weekdayName } from "@/lib/dates";
import type { DailyForecast } from "@shared/weather";

export function DailyForecastCard({ days }: { days: DailyForecast[] }) {
  const { format } = useUnit();
  const low = Math.min(...days.map((day) => day.min));
  const span = Math.max(...days.map((day) => day.max)) - low || 1;

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle className="text-lg">7 günlük tahmin</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border/60">
          {days.map((day, index) => (
            <li key={day.date} className="flex items-center gap-2 py-2.5 sm:gap-3 text-sm">
              <span className="w-[4.75rem] shrink-0 font-medium">
                {index === 0 ? "Bugün" : weekdayName(day.date, "long")}
              </span>
              <span title={day.description} className="shrink-0">
                <WeatherIcon condition={day.condition} description={day.description} className="h-5 w-5" />
              </span>
              <span
                className="flex w-12 shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground"
                title="Yağış ihtimali"
              >
                <Droplets className="h-3.5 w-3.5" aria-hidden />
                <span className="sr-only">Yağış ihtimali</span>
                {day.precipitationChance === null ? "–" : `%${day.precipitationChance}`}
              </span>
              <span className="w-7 shrink-0 text-right tabular-nums text-muted-foreground">
                <span className="sr-only">En düşük </span>
                {format(day.min)}
              </span>
              <span className="relative h-1.5 min-w-8 flex-1 rounded-full bg-secondary" aria-hidden>
                <span
                  className="absolute inset-y-0 min-w-1.5 rounded-full bg-[var(--chart-temperature)]"
                  style={{
                    left: `${((day.min - low) / span) * 100}%`,
                    right: `${100 - ((day.max - low) / span) * 100}%`
                  }}
                />
              </span>
              <span className="w-7 shrink-0 text-right font-semibold tabular-nums">
                <span className="sr-only">En yüksek </span>
                {format(day.max)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
