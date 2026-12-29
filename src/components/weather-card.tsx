import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeatherDetails } from "@/components/weather-details";
import { useUnit } from "@/contexts/unit-context";
import type { WeatherData } from "@/lib/weather";

interface WeatherCardProps {
  data: WeatherData;
  /** Başlığın sağında gösterilen düğme */
  action?: ReactNode;
}

export function WeatherCard({ data, action }: WeatherCardProps) {
  const { format } = useUnit();
  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>
              {[data.city, data.country].filter(Boolean).join(", ")}
            </CardTitle>
            <CardDescription className="mt-1">{data.description}</CardDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Badge variant="secondary" title="Şehrin yerel saati">
              {data.observedAt}
            </Badge>
            {action}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex items-end gap-2">
          <span className="text-6xl font-bold leading-none">{format(data.temperature)}</span>
          <span className="pb-2 text-sm text-muted-foreground">Hissedilen {format(data.feelsLike)}</span>
        </div>
        <WeatherDetails data={data} />
      </CardContent>
    </Card>
  );
}