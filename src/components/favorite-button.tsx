import { Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  signedIn: boolean;
  active: boolean;
  disabled: boolean;
  onToggle: () => void;
}

export function FavoriteButton({ signedIn, active, disabled, onToggle }: FavoriteButtonProps) {
  if (!signedIn) {
    return (
      <Button asChild variant="ghost" size="icon">
        <Link to="/login" aria-label="Favorilere eklemek için giriş yap" title="Favorilere eklemek için giriş yap">
          <Star className="h-5 w-5" />
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={active}
      aria-label="Favori"
      title={active ? "Favorilerden çıkar" : "Favorilere ekle"}
      disabled={disabled}
      onClick={onToggle}
    >
      <Star className={cn("h-5 w-5", active && "fill-amber-400 text-amber-400")} />
    </Button>
  );
}
