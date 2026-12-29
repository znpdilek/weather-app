import { LogIn, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";

export function UserMenu() {
  const { user, loading, signOut } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <Button asChild variant="ghost" size="sm" className="gap-2">
        <Link to="/login">
          <LogIn className="h-4 w-4" />
          Giriş yap
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/70 px-3 py-2 backdrop-blur">
      <div className="hidden flex-col text-right text-xs sm:flex">
        <span className="text-muted-foreground">Giriş yapıldı</span>
        <span className="max-w-[200px] truncate text-foreground" title={user.email ?? ""}>
          {user.email ?? "Bilinmeyen"}
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => signOut()}
        aria-label="Çıkış yap"
        className="gap-2"
      >
        <LogOut className="h-4 w-4" />
        Çıkış
      </Button>
    </div>
  );
}
