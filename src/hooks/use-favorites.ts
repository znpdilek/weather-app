import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import {
  addFavorite,
  isSamePlace,
  listFavorites,
  removeFavorite,
  toFavorite,
  type FavoriteCity
} from "@/lib/favorites";

export function useFavorites() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userIdRef = useRef(userId);

  const [favorites, setFavorites] = useState<FavoriteCity[]>([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    userIdRef.current = userId;
    // Hesap değişince önceki kullanıcının listesi ekranda kalmasın.
    setFavorites([]);
    setReady(false);
    setError(null);
    if (!userId) return;

    let active = true;
    listFavorites()
      .then((list) => {
        if (!active) return;
        setFavorites(list);
        setReady(true);
      })
      .catch(() => {
        if (active) setError("Favorilerin yüklenemedi. Sayfayı yenileyerek tekrar dene.");
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const isFavorite = (city: FavoriteCity) => favorites.some((item) => isSamePlace(item, city));

  const toggle = async (city: FavoriteCity) => {
    if (!ready || saving) return;
    const remove = isFavorite(city);
    setSaving(true);
    setError(null);
    try {
      await (remove ? removeFavorite(city) : addFavorite(city));
      if (userIdRef.current === userId) {
        setFavorites((list) => {
          const others = list.filter((item) => !isSamePlace(item, city));
          return remove ? others : [...others, toFavorite(city)];
        });
      }
    } catch {
      if (userIdRef.current === userId) {
        setError(remove ? "Favori silinemedi. Tekrar dene." : "Favori eklenemedi. Tekrar dene.");
      }
    }
    setSaving(false);
  };

  return { signedIn: userId !== null, favorites, ready, saving, error, isFavorite, toggle };
}
