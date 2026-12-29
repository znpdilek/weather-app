import { describe, expect, it } from "vitest";
import { MAX_STOPS, pickStops, thinLine, timePoints } from "./route-stops.js";

const straight = (count: number, seconds: number) =>
  timePoints(
    Array.from({ length: count + 1 }, (_, i): [number, number] => [i / 100, 0]),
    { distance: Array(count).fill(1000), duration: Array(count).fill(seconds) },
    count * seconds
  );

describe("timePoints", () => {
  it("parça sürelerini toplam yol süresine ölçekler", () => {
    const points = timePoints([[0, 0], [1, 0], [2, 0]], { distance: [10, 20], duration: [50, 50] }, 200);
    expect(points.map((p) => [p.distance, p.duration])).toEqual([[0, 0], [10, 100], [30, 200]]);
  });
});

describe("pickStops", () => {
  it("yaklaşık 45 dakikada bir durak seçer, uçları korur", () => {
    const stops = pickStops(straight(180, 60));
    expect(stops.map((s) => s.duration / 60)).toEqual([0, 45, 90, 135, 180]);
    expect(stops[4].lon).toBe(1.8);
  });

  it("kısa yolda en az üç, uzun yolda en fazla sınır kadar durak seçer", () => {
    expect(pickStops(straight(10, 60))).toHaveLength(3);
    expect(pickStops(straight(1200, 60))).toHaveLength(MAX_STOPS);
  });

  it("mesafeye değil zamana göre böler", () => {
    const points = timePoints([[0, 0], [1, 0], [2, 0]], { distance: [100, 100], duration: [900, 2700] }, 3600);
    const middle = pickStops(points)[1];
    expect(middle.duration).toBe(1800);
    expect(middle.distance).toBeCloseTo(100 + 100 / 3);
  });
});

it("thinLine uzun çizgiyi kısaltır ve son noktayı korur", () => {
  const line = thinLine(straight(5001, 1));
  expect(line.length).toBeLessThanOrEqual(402);
  expect(line[line.length - 1]).toEqual([0, 50.01]);
});
