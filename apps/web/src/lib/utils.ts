import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatEther, parseEther } from "@memepad/shared";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ETH_USD_PRICE = Number(import.meta.env.VITE_ETH_USD_PRICE) || 0;

export function formatMarketCap(ethMarketCap: number, ethUsdPrice: number = ETH_USD_PRICE): string {
  if (!Number.isFinite(ethMarketCap) || ethMarketCap <= 0) return "—";

  if (ethUsdPrice > 0) {
    const usd = ethMarketCap * ethUsdPrice;
    if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
    if (usd >= 1_000) return `$${(usd / 1_000).toFixed(1)}K`;
    return `$${usd.toFixed(2)}`;
  }

  if (ethMarketCap >= 1) return `${ethMarketCap.toFixed(2)} ETH`;
  if (ethMarketCap >= 0.01) return `${ethMarketCap.toFixed(4)} ETH`;
  return `${ethMarketCap.toFixed(6)} ETH`;
}

export function formatCoinSupply(supply: number = 1_000_000_000): string {
  if (supply >= 1_000_000_000) {
    const billions = supply / 1_000_000_000;
    return Number.isInteger(billions) ? `${billions}B` : `${billions.toFixed(2)}B`;
  }
  if (supply >= 1_000_000) return `${(supply / 1_000_000).toFixed(1)}M`;
  if (supply >= 1_000) return `${Math.round(supply / 1_000)}K`;
  return supply.toLocaleString();
}

export function shortenAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatAmount(value: string | number | undefined | null, maxDecimals = 4): string | null {
  if (value == null || value === "") return null;

  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (num === 0) return "0";
  if (num > 0 && num < 0.0001) return "<0.0001";

  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function trimDecimals(value: string, maxDecimals = 6): string {
  const [whole, fraction = ""] = value.split(".");
  if (!fraction) return whole;
  const trimmed = fraction.slice(0, maxDecimals).replace(/0+$/, "");
  return trimmed ? `${whole}.${trimmed}` : whole;
}

export function toWei(value: string | null | undefined): bigint {
  if (!value) return 0n;
  try {
    return parseEther(value);
  } catch {
    return 0n;
  }
}

export function percentOf(balance: string | null | undefined, percent: number): string {
  const wei = toWei(balance);
  if (wei <= 0n) return "";
  const amount = percent >= 100 ? wei : (wei * BigInt(percent)) / 100n;
  return amount > 0n ? formatEther(amount) : "";
}
