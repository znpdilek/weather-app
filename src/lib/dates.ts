/** "2026-12-29" veya "2026-12-29T18:00" değerinin gün adı; tarayıcının saat diliminden etkilenmez. */
export function weekdayName(date: string, style: "short" | "long" = "short"): string {
  return new Intl.DateTimeFormat("tr-TR", { weekday: style, timeZone: "UTC" }).format(
    new Date(`${date.slice(0, 10)}T12:00:00Z`)
  );
}
