import { describe, expect, it } from "vitest";
import { ethToWei, formatEther, parseEther, weiToNumber } from "./units";

describe("units", () => {
  it("parses whole and fractional amounts", () => {
    expect(parseEther("1")).toBe(10n ** 18n);
    expect(parseEther("0.5")).toBe(5n * 10n ** 17n);
    expect(parseEther(".25")).toBe(25n * 10n ** 16n);
    expect(parseEther("0.000000000000000001")).toBe(1n);
  });

  it("rejects malformed input", () => {
    expect(() => parseEther("")).toThrow();
    expect(() => parseEther(".")).toThrow();
    expect(() => parseEther("-1")).toThrow();
    expect(() => parseEther("1e18")).toThrow();
    expect(() => parseEther("0.0000000000000000001")).toThrow();
  });

  it("formats wei without trailing zeros", () => {
    expect(formatEther(10n ** 18n)).toBe("1");
    expect(formatEther(15n * 10n ** 17n)).toBe("1.5");
    expect(formatEther(1n)).toBe("0.000000000000000001");
    expect(formatEther(-5n * 10n ** 17n)).toBe("-0.5");
  });

  it("round-trips values", () => {
    for (const value of ["0", "3.14159", "1000000", "0.0001"]) {
      expect(formatEther(parseEther(value))).toBe(value);
    }
  });

  it("converts between numbers and wei", () => {
    expect(weiToNumber(parseEther("2.5"))).toBe(2.5);
    expect(ethToWei(0.1)).toBe(parseEther("0.1"));
    expect(ethToWei(25)).toBe(parseEther("25"));
    expect(ethToWei(1e-7)).toBe(parseEther("0.0000001"));
    expect(ethToWei(1.2345678901234567e-5)).toBe(parseEther("0.000012345678901234"));
    expect(() => ethToWei(-1)).toThrow();
  });
});
