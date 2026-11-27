import { describe, expect, it } from "vitest";
import { COIN_SUPPLY_WEI, CREATION_FEE_WEI, createRng, parseEther } from "@memepad/shared";
import { Ledger, normalizeAddress } from "./ledger.js";

function setup() {
  const ledger = new Ledger(createRng(1));
  const alice = ledger.newAddress();
  const bob = ledger.newAddress();
  ledger.fund(alice, parseEther("10"));
  ledger.fund(bob, parseEther("10"));
  return { ledger, alice, bob };
}

describe("Ledger", () => {
  it("normalizes and validates addresses", () => {
    expect(normalizeAddress("0xABCDEFabcdef0000000000000000000000000000")).toBe(
      "0xabcdefabcdef0000000000000000000000000000",
    );
    expect(() => normalizeAddress("0x123")).toThrow("Invalid address");
  });

  it("charges the creation fee and mints the supply to the curve", () => {
    const { ledger, alice } = setup();
    const { address } = ledger.createCoin(alice);

    expect(ledger.ethBalanceOf(alice)).toBe(parseEther("10") - CREATION_FEE_WEI);
    expect(ledger.ethBalanceOf(ledger.feeRecipient)).toBe(CREATION_FEE_WEI);
    expect(ledger.coinBalanceOf(address, ledger.curveAddress)).toBe(COIN_SUPPLY_WEI);
    expect(ledger.holders(address)).toEqual([]);
  });

  it("rejects coin creation without enough ETH", () => {
    const { ledger } = setup();
    expect(() => ledger.createCoin(ledger.newAddress())).toThrow("Insufficient ETH");
  });

  it("executes buys and sells while conserving balances", () => {
    const { ledger, alice, bob } = setup();
    const { address } = ledger.createCoin(alice);
    const feeAfterCreate = ledger.ethBalanceOf(ledger.feeRecipient);

    const buy = ledger.buy(address, bob, parseEther("1"), 1000);
    expect(buy.side).toBe("buy");
    expect(ledger.ethBalanceOf(bob)).toBe(parseEther("9"));
    expect(ledger.coinBalanceOf(address, bob)).toBe(buy.coinAmount);
    expect(ledger.ethBalanceOf(ledger.feeRecipient) - feeAfterCreate).toBe(parseEther("0.01"));
    expect(ledger.holders(address)).toEqual([{ wallet: bob, balance: buy.coinAmount }]);

    const sell = ledger.sell(address, bob, buy.coinAmount, 2000);
    expect(sell.side).toBe("sell");
    expect(ledger.coinBalanceOf(address, bob)).toBe(0n);
    expect(ledger.ethBalanceOf(bob)).toBe(parseEther("9") + sell.ethAmount);
    expect(ledger.coinBalanceOf(address, ledger.curveAddress)).toBe(COIN_SUPPLY_WEI);
    expect(sell.blockNumber).toBeGreaterThan(buy.blockNumber);
  });

  it("rejects trades beyond the wallet balance", () => {
    const { ledger, alice, bob } = setup();
    const { address } = ledger.createCoin(alice);
    expect(() => ledger.buy(address, bob, parseEther("11"), 0)).toThrow("Insufficient ETH balance");
    expect(() => ledger.sell(address, bob, 1n, 0)).toThrow("Insufficient coin balance");
    expect(() => ledger.buy(address, bob, 0n, 0)).toThrow("greater than zero");
  });

  it("rejects trades on unknown pools", () => {
    const { ledger, bob } = setup();
    expect(() => ledger.buy(ledger.newAddress(), bob, parseEther("1"), 0)).toThrow("Pool not found");
  });

  it("sorts holders by balance", () => {
    const { ledger, alice, bob } = setup();
    const { address } = ledger.createCoin(alice);
    ledger.buy(address, alice, parseEther("0.1"), 0);
    ledger.buy(address, bob, parseEther("2"), 0);
    expect(ledger.holders(address).map((h) => h.wallet)).toEqual([bob, alice]);
  });
});
