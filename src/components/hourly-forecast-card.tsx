import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WeatherIcon } from "@/components/weather-icon";
import { useUnit } from "@/contexts/unit-context";
import { weekdayName } from "@/lib/dates";
import type { HourlyForecast } from "@shared/weather";

const LEFT = 36;
const RIGHT = 12;
const TEMP_TOP = 24;
const TEMP_BOTTOM = 124;
const RAIN_TITLE = 156;
const RAIN_TOP = 170;
const RAIN_BOTTOM = 210;
const HEIGHT = 232;
const TOOLTIP_WIDTH = 168;

const hourOf = (hour: HourlyForecast) => hour.time.slice(11, 16);
const chanceText = (chance: number | null) => (chance === null ? "veri yok" : `%${chance}`);

/** Alt ucu düz, üst köşeleri yuvarlak çubuk. */
function barPath(x: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  const top = RAIN_BOTTOM - height;
  return `M${x},${RAIN_BOTTOM}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${RAIN_BOTTOM}Z`;
}

/** Sıcaklık ekseni için en fazla dört aralıklı, yuvarlak adımlar. */
function temperatureTicks(temps: number[]): number[] {
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const step = [2, 5, 10, 20].find((s) => Math.ceil(max / s) - Math.floor(min / s) <= 4) ?? 20;
  const first = Math.floor(min / step) * step;
  const last = Math.max(Math.ceil(max / step) * step, first + step);
  return Array.from({ length: (last - first) / step + 1 }, (_, i) => first + i * step);
}

export function HourlyForecastCard({ hours }: { hours: HourlyForecast[] }) {
  const { unit, convert, format } = useUnit();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const temps = hours.map((hour) => convert(hour.temperature));
  const ticks = temperatureTicks(temps);
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const slot = (width - LEFT - RIGHT) / hours.length;
  const x = (i: number) => LEFT + slot * (i + 0.5);
  const y = (temp: number) => TEMP_BOTTOM - ((temp - low) / (high - low)) * (TEMP_BOTTOM - TEMP_TOP);
  const labelEvery = width < 420 ? 6 : 3;
  const barWidth = Math.min(24, slot - 2);

  const maxIndex = temps.indexOf(Math.max(...temps));
  const minIndex = temps.indexOf(Math.min(...temps));
  const labelled = maxIndex === minIndex ? [maxIndex] : [maxIndex, minIndex];
  const noRain = hours.every((hour) => hour.precipitationChance === 0);
  const activeHour = active === null ? null : hours[active];

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left - LEFT;
    setActive(Math.min(hours.length - 1, Math.max(0, Math.floor(offset / slot))));
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(hours.length - 1, Math.max(0, (current ?? 0) + step)));
  };

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle className="text-lg">Önümüzdeki 24 saat</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          ref={containerRef}
          role="group"
          tabIndex={0}
          aria-label={`Saatlik tahmin grafiği. En yüksek ${format(hours[maxIndex].temperature)}, saat ${hourOf(hours[maxIndex])}. En düşük ${format(hours[minIndex].temperature)}, saat ${hourOf(hours[minIndex])}. Saatler arasında ok tuşlarıyla gezin.`}
          className="relative touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ height: HEIGHT }}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setActive((current) => current ?? 0);
          }}
          onBlur={() => setActive(null)}
          onKeyDown={handleKey}
        >
          {width > 0 && (
            <svg width={width} height={HEIGHT} aria-hidden className="block text-[11px]">
              <text x={0} y={10} className="fill-muted-foreground">
                Sıcaklık (°{unit})
              </text>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} className="stroke-border" />
                  <text x={LEFT - 8} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground tabular-nums">
                    {tick}
                  </text>
                </g>
              ))}

              <text x={0} y={RAIN_TITLE} className="fill-muted-foreground">
                Yağış ihtimali (%)
              </text>
              {[0, 100].map((tick) => {
                const lineY = tick === 0 ? RAIN_BOTTOM : RAIN_TOP;
                return (
                  <g key={tick}>
                    <line x1={LEFT} x2={width - RIGHT} y1={lineY} y2={lineY} className="stroke-border" />
                    <text x={LEFT - 8} y={lineY + 4} textAnchor="end" className="fill-muted-foreground tabular-nums">
                      {tick}
                    </text>
                  </g>
                );
              })}
              {hours.map((hour, i) =>
                hour.precipitationChance ? (
                  <path
                    key={hour.time}
                    d={barPath(x(i) - barWidth / 2, barWidth, (hour.precipitationChance / 100) * (RAIN_BOTTOM - RAIN_TOP))}
                    fill="var(--chart-precipitation)"
                    className={active === i ? "brightness-125" : undefined}
                  />
                ) : null
              )}
              {noRain && (
                <text
                  x={(LEFT + width - RIGHT) / 2}
                  y={(RAIN_TOP + RAIN_BOTTOM) / 2 + 4}
                  textAnchor="middle"
                  className="fill-muted-foreground"
                >
                  Yağış beklenmiyor
                </text>
              )}

              {hours.map((hour, i) =>
                i % labelEvery === 0 ? (
                  <text key={hour.time} x={x(i)} y={HEIGHT - 6} textAnchor="middle" className="fill-muted-foreground tabular-nums">
                    {hourOf(hour)}
                  </text>
                ) : null
              )}

              {active !== null && (
                <line x1={x(active)} x2={x(active)} y1={TEMP_TOP} y2={RAIN_BOTTOM} className="stroke-muted-foreground" />
              )}

              <polyline
                points={hours.map((_, i) => `${x(i)},${y(temps[i])}`).join(" ")}
                fill="none"
                stroke="var(--chart-temperature)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {[...new Set(active === null ? labelled : [...labelled, active])].map((i) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(temps[i])}
                  r={4}
                  fill="var(--chart-temperature)"
                  strokeWidth={2}
                  className="stroke-card"
                />
              ))}
              {labelled.map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={y(temps[i]) + (i === maxIndex ? -9 : 18)}
                  textAnchor="middle"
                  className="fill-foreground text-xs font-semibold"
                >
                  {format(hours[i].temperature)}
                </text>
              ))}
            </svg>
          )}

          {active !== null && activeHour && (
            <div
              role="status"
              className="pointer-events-none absolute top-0 rounded-md border bg-background px-3 py-2 text-xs shadow-lg"
              style={{
                width: TOOLTIP_WIDTH,
                left:
                  x(active) + 12 + TOOLTIP_WIDTH <= width
                    ? x(active) + 12
                    : Math.max(0, x(active) - 12 - TOOLTIP_WIDTH)
              }}
            >
              <p className="mb-1 flex items-center justify-between text-muted-foreground">
                {weekdayName(activeHour.time)} {hourOf(activeHour)}
                <WeatherIcon
                  condition={activeHour.condition}
                  description={activeHour.description}
                  isDay={activeHour.isDay}
                  className="h-4 w-4"
                />
              </p>
              <p>{activeHour.description}</p>
              <p className="mt-1 flex items-center gap-2">
                <span className="h-0.5 w-3 rounded bg-[var(--chart-temperature)]" aria-hidden />
                <strong>{format(activeHour.temperature)}</strong>
                <span className="text-muted-foreground">Sıcaklık</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="h-0.5 w-3 rounded bg-[var(--chart-precipitation)]" aria-hidden />
                <strong>{chanceText(activeHour.precipitationChance)}</strong>
                <span className="text-muted-foreground">Yağış ihtimali</span>
              </p>
            </div>
          )}
        </div>

        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Tablo olarak göster</summary>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 font-medium">Saat</th>
                <th className="font-medium">Hava</th>
                <th className="text-right font-medium">Sıcaklık</th>
                <th className="text-right font-medium">Yağış</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((hour) => (
                <tr key={hour.time} className="border-t border-border/60">
                  <td className="py-1">{hourOf(hour)}</td>
                  <td>{hour.description}</td>
                  <td className="text-right">{format(hour.temperature)}</td>
                  <td className="text-right">{chanceText(hour.precipitationChance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </CardContent>
    </Card>
  );
}
