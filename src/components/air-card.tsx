import { Leaf, Sun, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { airQualityLevel, uvLevel, type Level } from "@/lib/air";
import type { AirQuality } from "@shared/weather";

interface AirCardProps {
  /** Veri alınamadıysa null */
  air: AirQuality | null;
  uvMax: number | null;
}

const decimal = (value: number) => value.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

export function AirCard({ air, uvMax }: AirCardProps) {
  const particles = [
    air?.pm25 != null && `PM2.5: ${decimal(air.pm25)}`,
    air?.pm10 != null && `PM10: ${decimal(air.pm10)}`
  ].filter(Boolean);

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle className="text-lg">Hava kalitesi ve UV</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <Tile
          icon={Leaf}
          title="Hava kalitesi (Avrupa indeksi)"
          value={air && air.index}
          level={air && airQualityLevel(air.index)}
          note={particles.length > 0 ? `${particles.join(" · ")} µg/m³` : undefined}
        />
        <Tile
          icon={Sun}
          title="Bugünün en yüksek UV'si"
          value={uvMax === null ? null : Math.round(uvMax)}
          level={uvMax === null ? null : uvLevel(uvMax)}
        />
      </CardContent>
    </Card>
  );
}

interface TileProps {
  icon: LucideIcon;
  title: string;
  value: number | null;
  level: Level | null;
  note?: string;
}

function Tile({ icon: Icon, title, value, level, note }: TileProps) {
  return (
    <div className="rounded-lg border border-border/70 bg-secondary/50 p-3">
      <p className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-4 w-4 shrink-0" aria-hidden />
        {title}
      </p>
      {value === null || !level ? (
        <p className="text-sm text-muted-foreground">Şu anda veri yok.</p>
      ) : (
        <>
          <p className="text-lg font-semibold">
            {value} <span className="text-sm font-medium">{level.label}</span>
          </p>
          <p className="text-xs text-muted-foreground">{level.advice}</p>
          {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
        </>
      )}
    </div>
  );
}
