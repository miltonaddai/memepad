import {
  BPS_DENOMINATOR,
  COIN_SUPPLY,
  COIN_SUPPLY_WEI,
  PROTOCOL_FEE_BPS,
  VIRTUAL_COINS_WEI,
  VIRTUAL_ETH_WEI,
} from "./constants";
import { weiToNumber } from "./units";

export interface PoolReserves {
  virtualEth: bigint;
  virtualCoins: bigint;
  realEth: bigint;
  realCoins: bigint;
}

export interface BuyQuote {
  coinsOut: bigint;
  fee: bigint;
  ethIn: bigint;
}

export interface SellQuote {
  ethOut: bigint;
  fee: bigint;
  ethGross: bigint;
}

export class InsufficientLiquidityError extends Error {
  constructor() {
    super("Insufficient liquidity");
    this.name = "InsufficientLiquidityError";
  }
}

export function createPool(): PoolReserves {
  return {
    virtualEth: VIRTUAL_ETH_WEI,
    virtualCoins: VIRTUAL_COINS_WEI,
    realEth: 0n,
    realCoins: COIN_SUPPLY_WEI,
  };
}

export function feeFor(amount: bigint, feeBps: bigint = PROTOCOL_FEE_BPS): bigint {
  return (amount * feeBps) / BPS_DENOMINATOR;
}

export function coinsForEth(pool: PoolReserves, ethIn: bigint): bigint {
  if (ethIn <= 0n) return 0n;
  const ethRes = pool.virtualEth + pool.realEth;
  const coinRes = pool.virtualCoins + pool.realCoins;
  const k = ethRes * coinRes;
  return coinRes - k / (ethRes + ethIn);
}

export function ethForCoins(pool: PoolReserves, coinsIn: bigint): bigint {
  if (coinsIn <= 0n) return 0n;
  const ethRes = pool.virtualEth + pool.realEth;
  const coinRes = pool.virtualCoins + pool.realCoins;
  const k = ethRes * coinRes;
  return ethRes - k / (coinRes + coinsIn);
}

export function quoteBuy(
  pool: PoolReserves,
  ethAmount: bigint,
  feeBps: bigint = PROTOCOL_FEE_BPS,
): BuyQuote {
  const fee = feeFor(ethAmount, feeBps);
  const ethIn = ethAmount - fee;
  return { coinsOut: coinsForEth(pool, ethIn), fee, ethIn };
}

export function quoteSell(
  pool: PoolReserves,
  coinAmount: bigint,
  feeBps: bigint = PROTOCOL_FEE_BPS,
): SellQuote {
  let ethGross = ethForCoins(pool, coinAmount);
  if (ethGross > pool.realEth) ethGross = pool.realEth;
  const fee = feeFor(ethGross, feeBps);
  return { ethOut: ethGross - fee, fee, ethGross };
}

export function applyBuy(
  pool: PoolReserves,
  ethAmount: bigint,
  feeBps: bigint = PROTOCOL_FEE_BPS,
): { pool: PoolReserves; quote: BuyQuote } {
  if (ethAmount <= 0n) throw new Error("No ETH sent");
  const quote = quoteBuy(pool, ethAmount, feeBps);
  if (quote.coinsOut <= 0n || quote.coinsOut > pool.realCoins) {
    throw new InsufficientLiquidityError();
  }
  return {
    pool: {
      ...pool,
      realEth: pool.realEth + quote.ethIn,
      realCoins: pool.realCoins - quote.coinsOut,
    },
    quote,
  };
}

export function applySell(
  pool: PoolReserves,
  coinAmount: bigint,
  feeBps: bigint = PROTOCOL_FEE_BPS,
): { pool: PoolReserves; quote: SellQuote } {
  if (coinAmount <= 0n) throw new Error("No coins sent");
  const quote = quoteSell(pool, coinAmount, feeBps);
  if (quote.ethGross <= 0n) throw new InsufficientLiquidityError();
  return {
    pool: {
      ...pool,
      realEth: pool.realEth - quote.ethGross,
      realCoins: pool.realCoins + coinAmount,
    },
    quote,
  };
}

export function spotPrice(pool: PoolReserves): number {
  const coinRes = weiToNumber(pool.virtualCoins + pool.realCoins);
  if (coinRes <= 0) return 0;
  return weiToNumber(pool.virtualEth + pool.realEth) / coinRes;
}

export function initialSpotPrice(): number {
  return spotPrice(createPool());
}

export function marketCapFromPrice(priceEth: number): number {
  if (!Number.isFinite(priceEth) || priceEth <= 0) return 0;
  return priceEth * COIN_SUPPLY;
}

export function progressPercent(pool: PoolReserves): number {
  const sold = COIN_SUPPLY_WEI > pool.realCoins ? COIN_SUPPLY_WEI - pool.realCoins : 0n;
  const percent = Number((sold * 10_000n) / COIN_SUPPLY_WEI) / 100;
  return Math.min(100, Math.max(0, percent));
}

export function executionPrice(ethAmount: bigint, coinAmount: bigint): number {
  const coins = weiToNumber(coinAmount);
  if (coins <= 0) return 0;
  return weiToNumber(ethAmount) / coins;
}
