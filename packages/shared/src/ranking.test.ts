import { describe, expect, it } from "vitest";
import { computeHotScore, computePriceChangePercent, computeTrendingScore } from "./ranking";

describe("ranking", () => {
  it("weights views, holders, volume and trades for hot score", () => {
    expect(computeHotScore({ viewCount24h: 1, holders: 1, volume24h: 1, tradeCount24h: 1 })).toBe(20);
    expect(computeHotScore({ viewCount24h: 0, holders: 0, volume24h: 0 })).toBe(0);
  });

  it("boosts fresh coins with momentum", () => {
    const now = Date.parse("2026-01-01T12:00:00Z");
    const base = {
      priceChange5m: 10,
      priceChange15m: 10,
      volume5m: 1,
      volume15m: 3,
      tradeCount15m: 5,
    };
    const fresh = computeTrendingScore({ ...base, createdAt: "2026-01-01T11:00:00Z" }, now);
    const old = computeTrendingScore({ ...base, createdAt: "2025-12-01T00:00:00Z" }, now);
    expect(fresh).toBeGreaterThan(old);
    expect(fresh - old).toBeCloseTo(20, 5);
  });

  it("caps volume spikes and trade counts", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    const score = computeTrendingScore(
      {
        priceChange5m: 0,
        priceChange15m: 0,
        volume5m: 1000,
        volume15m: 3,
        tradeCount15m: 500,
        createdAt: "2020-01-01T00:00:00Z",
      },
      now,
    );
    expect(score).toBe(10 * 30 + 50 * 2);
  });

  it("computes percentage change", () => {
    expect(computePriceChangePercent(110, 100)).toBeCloseTo(10);
    expect(computePriceChangePercent(90, 100)).toBeCloseTo(-10);
    expect(computePriceChangePercent(5, 0)).toBe(100);
    expect(computePriceChangePercent(0, 0)).toBe(0);
  });
});
