import { fetchPlace, type CitySuggestion } from "@/lib/api";

/** Tarayıcıdan konum ister. Gizlilik için koordinat ~1 km'ye yuvarlanarak sunucuya gider. */
export async function findCurrentCity(): Promise<CitySuggestion> {
  if (!navigator.geolocation) throw new Error("Tarayıcın konum özelliğini desteklemiyor.");

  const position = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 600_000 })
  ).catch((error: GeolocationPositionError) => {
    throw new Error(
      error.code === error.PERMISSION_DENIED
        ? "Konum izni verilmedi. Tarayıcı ayarlarından izin verebilir ya da şehrini arayabilirsin."
        : "Konumun bulunamadı. Şehrini arayarak devam edebilirsin."
    );
  });

  const lat = Math.round(position.coords.latitude * 100) / 100;
  const lon = Math.round(position.coords.longitude * 100) / 100;
  const place = await fetchPlace(lat, lon).catch(() => null);
  return { name: place?.name ?? "Konumun", country: place?.country ?? "", state: place?.state, lat, lon };
}
