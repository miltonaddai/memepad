import { describe, expect, it } from "vitest";
import { createRng } from "@memepad/shared";
import { createSeededMarket, simulateTrade } from "./seed.js";

const NOW = Date.parse("2026-03-01T12:00:00Z");

describe("seeded market", () => {
  it("is deterministic for the same seed", () => {
    const a = createSeededMarket({ seed: 7, clock: () => NOW });
    const b = createSeededMarket({ seed: 7, clock: () => NOW });
    expect(a.listCoins("all")).toEqual(b.listCoins("all"));
    expect(a.accounts()).toEqual(b.accounts());
    expect(a.store.trades.length).toBe(b.store.trades.length);
  });

  it("differs between seeds", () => {
    const a = createSeededMarket({ seed: 1, clock: () => NOW });
    const b = createSeededMarket({ seed: 2, clock: () => NOW });
    expect(a.accounts()[0].address).not.toBe(b.accounts()[0].address);
  });

  it("creates coins, funded demo wallets and trade history", () => {
    const market = createSeededMarket({ seed: 1337, clock: () => NOW });
    expect(market.store.coins.size).toBe(15);
    expect(market.accounts()).toHaveLength(6);
    expect(market.store.trades.length).toBeGreaterThan(300);

    for (const account of market.accounts()) {
      expect(account.address).toMatch(/^0x[0-9a-f]{40}$/);
      expect(Number(market.balances(account.address).eth)).toBeGreaterThan(0);
    }

    const timestamps = market.store.trades.map((t) => t.timestamp);
    expect([...timestamps].sort((x, y) => x - y)).toEqual(timestamps);
    expect(timestamps.every((t) => t <= NOW)).toBe(true);

    const first = market.accounts()[0].address;
    expect(market.bookmarks(first)).toHaveLength(3);
  });

  it("supports a minimal seed without history", () => {
    const market = createSeededMarket({ seed: 3, clock: () => NOW, coinCount: 2, history: false });
    expect(market.store.coins.size).toBe(2);
    expect(market.store.comments.size).toBe(0);
  });

  it("simulates trades from bot wallets only", () => {
    const market = createSeededMarket({ seed: 9, clock: () => NOW, coinCount: 3, history: false });
    const before = market.store.trades.length;
    const rng = createRng(4);
    for (let i = 0; i < 20; i++) simulateTrade(market, rng);
    const newTrades = market.store.trades.slice(before);
    expect(newTrades.length).toBeGreaterThan(0);
    const demo = new Set(market.accounts().map((a) => a.address));
    expect(newTrades.some((t) => demo.has(t.trader))).toBe(false);
  });
});
