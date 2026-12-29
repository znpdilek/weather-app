import { Star } from "lucide-react";
import { isSamePlace, type FavoriteCity } from "@/lib/favorites";
import { cn } from "@/lib/utils";

interface FavoritesBarProps {
  favorites: FavoriteCity[];
  current: FavoriteCity;
  onSelect: (city: FavoriteCity) => void;
}

export function FavoritesBar({ favorites, current, onSelect }: FavoritesBarProps) {
  return (
    <nav aria-label="Favori şehirler" className="mt-3 w-full max-w-xl">
      <ul className="flex flex-wrap gap-2">
        {favorites.map((city) => {
          const selected = isSamePlace(city, current);
          return (
            <li key={`${city.lat},${city.lon}`} className="max-w-full">
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => onSelect(city)}
                className={cn(
                  "flex h-9 max-w-full items-center gap-1.5 rounded-lg border px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border bg-card/80 text-muted-foreground hover:text-foreground"
                )}
              >
                <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-hidden />
                <span className="truncate">{city.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
