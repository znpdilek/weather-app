import { ArrowRight, Route } from "lucide-react";
import { Link } from "react-router-dom";
import { formatTripPoint, type TripPoint } from "@/lib/trip-params";

/** Ana sayfadan Yol havasına geçiş; ekrandaki şehir çıkış yeri olarak hazır gelir. */
export function TripPromo({ from }: { from: TripPoint }) {
  return (
    <Link
      to={`/yol?${new URLSearchParams({ nereden: formatTripPoint(from) })}`}
      className="group flex w-full max-w-xl items-center gap-4 rounded-xl border border-primary/50 bg-card/85 p-4 outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="rounded-lg bg-primary/15 p-2.5">
        <Route className="h-5 w-5 text-primary" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Yola mı çıkıyorsun?</span>
        <span className="block text-sm text-muted-foreground">
          Yol boyunca, her noktaya varacağın saatteki havayı gör; daha uygun çıkış saatini bul.
        </span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
