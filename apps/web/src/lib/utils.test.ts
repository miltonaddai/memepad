import { describe, expect, it } from "vitest";
import {
  formatAmount,
  formatCoinSupply,
  formatMarketCap,
  percentOf,
  shortenAddress,
  toWei,
  trimDecimals,
} from "./utils";

describe("formatMarketCap", () => {
  it("formats ETH amounts when no USD price is set", () => {
    expect(formatMarketCap(12.345, 0)).toBe("12.35 ETH");
    expect(formatMarketCap(0.05, 0)).toBe("0.0500 ETH");
    expect(formatMarketCap(0.001, 0)).toBe("0.001000 ETH");
  });

  it("converts to USD when a price is given", () => {
    expect(formatMarketCap(10, 3000)).toBe("$30.0K");
    expect(formatMarketCap(1000, 3000)).toBe("$3.00M");
    expect(formatMarketCap(0.01, 3000)).toBe("$30.00");
  });

  it("returns a dash for empty values", () => {
    expect(formatMarketCap(0)).toBe("—");
    expect(formatMarketCap(Number.NaN)).toBe("—");
  });
});

describe("formatting helpers", () => {
  it("formats supply", () => {
    expect(formatCoinSupply()).toBe("1B");
    expect(formatCoinSupply(1_500_000_000)).toBe("1.50B");
    expect(formatCoinSupply(2_500_000)).toBe("2.5M");
    expect(formatCoinSupply(12_400)).toBe("12K");
    expect(formatCoinSupply(42)).toBe("42");
  });

  it("shortens addresses", () => {
    expect(shortenAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe("0x1234...5678");
    expect(shortenAddress("0x12")).toBe("0x12");
  });

  it("formats amounts", () => {
    expect(formatAmount(null)).toBeNull();
    expect(formatAmount("abc")).toBeNull();
    expect(formatAmount("0")).toBe("0");
    expect(formatAmount("0.00001")).toBe("<0.0001");
    expect(formatAmount(1.23456)).toBe("1.2346");
  });

  it("trims decimals", () => {
    expect(trimDecimals("1.123456789")).toBe("1.123456");
    expect(trimDecimals("1.500000")).toBe("1.5");
    expect(trimDecimals("2.000")).toBe("2");
    expect(trimDecimals("7")).toBe("7");
  });
});

describe("amount math", () => {
  it("parses wei safely", () => {
    expect(toWei("1")).toBe(10n ** 18n);
    expect(toWei("nope")).toBe(0n);
    expect(toWei(undefined)).toBe(0n);
  });

  it("computes percentages of a balance exactly", () => {
    expect(percentOf("10", 25)).toBe("2.5");
    expect(percentOf("10", 100)).toBe("10");
    expect(percentOf("0.000000000000000003", 50)).toBe("0.000000000000000001");
    expect(percentOf("0", 50)).toBe("");
    expect(percentOf(null, 50)).toBe("");
  });
});
