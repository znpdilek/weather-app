import { useEffect, useState } from "react";
import { Route as RouteIcon } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { BackgroundShell } from "@/components/background-shell";
import { SearchForm } from "@/components/search-form";
import { StatusState } from "@/components/status-state";
import { TripResult } from "@/components/trip-result";
import { Button } from "@/components/ui/button";
import { useTrip, type TripPoint } from "@/hooks/use-trip";
import { weekdayName } from "@/lib/dates";
import { localToUnix, unixToLocal } from "@/lib/trip";

const EXAMPLES: Array<{ from: TripPoint; to: TripPoint }> = [
  { from: { name: "Trabzon", lat: 41, lon: 39.72 }, to: { name: "Erzurum", lat: 39.9, lon: 41.27 } },
  { from: { name: "İstanbul", lat: 41.01, lon: 28.95 }, to: { name: "Ankara", lat: 39.93, lon: 32.86 } }
];

const DAYS = 3;
const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);
const SELECT_CLASS =
  "h-12 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Adresteki "41,39.72,Trabzon" değerini okur; bozuksa null. */
function parsePoint(raw: string | null): TripPoint | null {
  const match = /^(-?[\d.]+),(-?[\d.]+),(.{1,80})$/.exec(raw ?? "");
  if (!match) return null;
  const [lat, lon] = [Number(match[1]), Number(match[2])];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, name: match[3] } : null;
}

const formatPoint = ({ lat, lon, name }: TripPoint) => `${lat.toFixed(2)},${lon.toFixed(2)},${name}`;

const currentTime = () => Math.floor(Date.now() / 1000);

/** Unix saniye; sayfa uzun süre açık kalırsa geçmiş saatler listeden düşsün diye dakikada bir yenilenir. */
function useNow(): number {
  const [now, setNow] = useState(currentTime);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(currentTime()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function TripPage() {
  const [params, setParams] = useSearchParams();
  const fromParam = params.get("nereden");
  const toParam = params.get("nereye");
  const from = parsePoint(fromParam);
  const to = parsePoint(toParam);
  const { data, names, loading, error } = useTrip(from, to);

  // Rota gelene kadar kullanıcının, sonra çıkış yerinin saat dilimi geçerlidir.
  const offset = data?.weather[0].utcOffset ?? -new Date().getTimezoneOffset() * 60;
  const now = useNow();
  const nextHour = Math.ceil(now / 3600) * 3600;
  const firstDeparture = `${unixToLocal(nextHour, offset).slice(0, 13)}:00`;
  const days = Array.from({ length: DAYS }, (_, i) => unixToLocal(nextHour + i * 86400, offset).slice(0, 10));

  const requested = params.get("cikis") ?? "";
  const valid = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):00$/.test(requested) && days.includes(requested.slice(0, 10));
  const departure = valid && requested >= firstDeparture ? requested : firstDeparture;
  const [day, hour] = departure.split("T");

  const setDeparture = (value: string) =>
    setParams(
      (current) => {
        current.set("cikis", value);
        return current;
      },
      { replace: true }
    );

  const showTrip = (nextFrom: TripPoint, nextTo: TripPoint) =>
    setParams((current) => {
      current.set("nereden", formatPoint(nextFrom));
      current.set("nereye", formatPoint(nextTo));
      return current;
    });

  const stopNames = [from?.name, ...names.slice(1)];
  if (data) stopNames[data.route.stops.length - 1] = to?.name;

  return (
    <BackgroundShell>
      <header className="mb-6 w-full max-w-xl">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Yol havası</h1>
        <p className="text-sm text-foreground/80">
          Yol üzerindeki her noktanın, oraya varacağın saatteki havası ve daha uygun bir çıkış saati.
        </p>
      </header>

      <TripForm key={`${fromParam}|${toParam}`} from={from} to={to} loading={loading} onSubmit={showTrip} />

      <div className="mt-3 grid w-full max-w-xl grid-cols-2 gap-3">
        <label className="space-y-1 text-sm text-foreground/80">
          Çıkış günü
          <select
            value={day}
            onChange={(event) => setDeparture(`${event.target.value}T${hour}`)}
            className={`${SELECT_CLASS} text-foreground`}
          >
            {days.map((date) => (
              <option key={date} value={date}>
                {dayLabel(date, unixToLocal(now, offset).slice(0, 10))}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-foreground/80">
          Çıkış saati
          <select
            value={hour}
            onChange={(event) => setDeparture(`${day}T${event.target.value}`)}
            className={`${SELECT_CLASS} text-foreground`}
          >
            {HOURS.filter((option) => `${day}T${option}` >= firstDeparture).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>

      <main className="mt-6 flex w-full flex-col items-center gap-4">
        {!from && !to && (
          <div className="flex w-full max-w-xl flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Örnek dene:
            {EXAMPLES.map((example) => (
              <Button
                key={example.from.name}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => showTrip(example.from, example.to)}
              >
                {example.from.name} → {example.to.name}
              </Button>
            ))}
          </div>
        )}
        {loading && <StatusState type="loading" />}
        {error && <StatusState type="error" message={error} />}
        {data && (
          <TripResult
            data={data}
            names={stopNames}
            departsAt={localToUnix(departure, offset)}
            earliest={localToUnix(firstDeparture, offset)}
            latest={localToUnix(`${days[days.length - 1]}T23:00`, offset)}
            onSelectDeparture={(time) => setDeparture(unixToLocal(time, offset))}
          />
        )}
      </main>

      <footer className="mt-auto pt-10 text-center text-xs text-muted-foreground">
        Hava: <FooterLink href="https://open-meteo.com/">Open-Meteo</FooterLink> · Rota:{" "}
        <FooterLink href="https://routing.openstreetmap.de/about.html">OSRM / FOSSGIS</FooterLink>, ©{" "}
        <FooterLink href="https://www.openstreetmap.org/copyright">OpenStreetMap katkıcıları</FooterLink> ·{" "}
        <FooterLink href="https://www.openstreetmap.org/fixthemap">Haritadaki hatayı bildir</FooterLink>
      </footer>
    </BackgroundShell>
  );
}

function dayLabel(date: string, today: string): string {
  if (date === today) return "Bugün";
  return `${weekdayName(date, "long")}, ${Number(date.slice(8))}.${date.slice(5, 7)}`;
}

function FooterLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
      {children}
    </a>
  );
}

interface TripFormProps {
  from: TripPoint | null;
  to: TripPoint | null;
  loading: boolean;
  onSubmit: (from: TripPoint, to: TripPoint) => void;
}

function TripForm({ from: initialFrom, to: initialTo, loading, onSubmit }: TripFormProps) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [message, setMessage] = useState<string | null>(null);

  const submit = () => {
    if (!from || !to) {
      setMessage(`${!from ? "Çıkış" : "Varış"} yerini öneri listesinden seç.`);
      return;
    }
    setMessage(null);
    onSubmit(from, to);
  };

  return (
    // Nereden kutusunun önerileri alttaki alanların üstünde açılsın.
    <div className="relative z-20 w-full max-w-xl space-y-3">
      <div className="relative z-10">
        <SearchForm
          label="Nereden"
          placeholder="Nereden (örnek: Trabzon)"
          initialQuery={initialFrom?.name}
          onSelectCity={setFrom}
          onEdit={() => setFrom(null)}
          loading={false}
        />
      </div>
      <SearchForm
        label="Nereye"
        placeholder="Nereye (örnek: Erzurum)"
        initialQuery={initialTo?.name}
        onSelectCity={setTo}
        onEdit={() => setTo(null)}
        loading={false}
      />
      <Button type="button" onClick={submit} disabled={loading} className="h-12 w-full gap-2">
        <RouteIcon className="h-4 w-4" />
        Yolun havasını göster
      </Button>
      {message && (
        <p role="alert" className="text-sm text-rose-300">
          {message}
        </p>
      )}
    </div>
  );
}
