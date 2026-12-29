import { supabase } from "@/lib/supabase";
import type { CitySuggestion } from "@/lib/api";

export type FavoriteCity = Pick<CitySuggestion, "name" | "country" | "lat" | "lon">;

const COLUMNS = "name, country, lat, lon";
const UNIQUE_VIOLATION = "23505";

const round = (value: number) => Math.round(value * 100) / 100;

/** Tablodaki gibi iki ondalığa yuvarlar; aynı yer böylece hep aynı satıra denk gelir. */
export function toFavorite({ name, country, lat, lon }: FavoriteCity): FavoriteCity {
  return { name, country, lat: round(lat), lon: round(lon) };
}

export function isSamePlace(a: FavoriteCity, b: FavoriteCity): boolean {
  return round(a.lat) === round(b.lat) && round(a.lon) === round(b.lon);
}

function client() {
  if (!supabase) throw new Error("Üyelik şu anda kullanılamıyor.");
  return supabase;
}

// Sorgularda kullanıcı süzgeci yok: kimin hangi satırı göreceğini veritabanındaki
// satır düzeyi güvenlik kuralları belirler (supabase/migrations).

export async function listFavorites(): Promise<FavoriteCity[]> {
  const { data, error } = await client().from("favorites").select(COLUMNS).order("created_at");
  if (error) throw error;
  return data;
}

export async function addFavorite(city: FavoriteCity): Promise<void> {
  const { error } = await client().from("favorites").insert(toFavorite(city));
  // Başka bir sekmede zaten eklendiyse sonuç aynıdır.
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

export async function removeFavorite(city: FavoriteCity): Promise<void> {
  const { lat, lon } = toFavorite(city);
  const { error } = await client().from("favorites").delete().eq("lat", lat).eq("lon", lon);
  if (error) throw error;
}
