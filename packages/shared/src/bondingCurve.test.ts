import { describe, expect, it } from "vitest";
import {
  InsufficientLiquidityError,
  applyBuy,
  applySell,
  coinsForEth,
  createPool,
  ethForCoins,
  initialSpotPrice,
  marketCapFromPrice,
  progressPercent,
  quoteBuy,
  quoteSell,
  spotPrice,
} from "./bondingCurve";
import { COIN_SUPPLY_WEI } from "./constants";
import { parseEther } from "./units";

describe("bonding curve", () => {
  it("starts with the full supply in the pool", () => {
    const pool = createPool();
    expect(pool.realCoins).toBe(COIN_SUPPLY_WEI);
    expect(pool.realEth).toBe(0n);
    expect(progressPercent(pool)).toBe(0);
  });

  it("takes a 1% fee on buys", () => {
    const quote = quoteBuy(createPool(), parseEther("1"));
    expect(quote.fee).toBe(parseEther("0.01"));
    expect(quote.ethIn).toBe(parseEther("0.99"));
    expect(quote.coinsOut).toBe(coinsForEth(createPool(), parseEther("0.99")));
  });

  it("matches the constant-product formula", () => {
    const pool = createPool();
    const ethIn = parseEther("3");
    const ethRes = pool.virtualEth + pool.realEth;
    const coinRes = pool.virtualCoins + pool.realCoins;
    const expected = coinRes - (ethRes * coinRes) / (ethRes + ethIn);
    expect(coinsForEth(pool, ethIn)).toBe(expected);
  });

  it("raises the price after a buy and lowers it after a sell", () => {
    const start = createPool();
    const { pool: afterBuy, quote } = applyBuy(start, parseEther("2"));
    expect(spotPrice(afterBuy)).toBeGreaterThan(spotPrice(start));
    expect(afterBuy.realEth).toBe(quote.ethIn);
    expect(afterBuy.realCoins).toBe(start.realCoins - quote.coinsOut);
    expect(progressPercent(afterBuy)).toBeGreaterThan(0);

    const { pool: afterSell } = applySell(afterBuy, quote.coinsOut / 2n);
    expect(spotPrice(afterSell)).toBeLessThan(spotPrice(afterBuy));
  });

  it("never pays out more ETH than the pool holds", () => {
    const { pool, quote } = applyBuy(createPool(), parseEther("0.5"));
    const sell = quoteSell(pool, quote.coinsOut * 10n);
    expect(sell.ethGross).toBeLessThanOrEqual(pool.realEth);
    expect(ethForCoins(pool, quote.coinsOut * 10n)).toBeGreaterThan(pool.realEth);
  });

  it("returns slightly less ETH on a round trip because of fees", () => {
    const ethAmount = parseEther("1");
    const { pool, quote } = applyBuy(createPool(), ethAmount);
    const { quote: sellQuote } = applySell(pool, quote.coinsOut);
    expect(sellQuote.ethOut).toBeLessThan(ethAmount);
    expect(sellQuote.ethOut).toBeGreaterThan(parseEther("0.97"));
  });

  it("rejects empty or impossible trades", () => {
    expect(() => applyBuy(createPool(), 0n)).toThrow("No ETH sent");
    expect(() => applySell(createPool(), 0n)).toThrow("No coins sent");
    expect(() => applySell(createPool(), parseEther("1000"))).toThrow(InsufficientLiquidityError);
  });

  it("derives market cap from price", () => {
    const price = initialSpotPrice();
    expect(price).toBeCloseTo(30 / 2_073_000_000, 18);
    expect(marketCapFromPrice(price)).toBeCloseTo(price * 1_000_000_000, 10);
    expect(marketCapFromPrice(0)).toBe(0);
    expect(marketCapFromPrice(Number.NaN)).toBe(0);
  });
});
