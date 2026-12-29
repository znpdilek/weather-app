import { expect, it } from "vitest";
import { formatTripPoint, parseTripPoint } from "./trip-params";

it("noktayı adrese yazıp geri okur", () => {
  const raw = formatTripPoint({ name: "Kahta, Adıyaman", lat: 37.786, lon: 38.6237 });
  expect(raw).toBe("37.79,38.62,Kahta, Adıyaman");
  expect(parseTripPoint(raw)).toEqual({ name: "Kahta, Adıyaman", lat: 37.79, lon: 38.62 });
});

it.each([null, "", "Trabzon", "41,39", "91,0,X", "0,181,X", "1.2.3,4,X"])("bozuk değeri reddeder: %s", (raw) =>
  expect(parseTripPoint(raw)).toBeNull()
);
