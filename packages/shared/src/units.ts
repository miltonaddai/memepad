import { WEI_PER_ETH } from "./constants";

const DECIMALS = 18;
const DECIMAL_PATTERN = /^\d*(\.\d*)?$/;

export function parseEther(value: string): bigint {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "." || !DECIMAL_PATTERN.test(trimmed)) {
    throw new Error(`Invalid amount: "${value}"`);
  }

  const [whole = "", fraction = ""] = trimmed.split(".");
  if (fraction.length > DECIMALS) {
    throw new Error(`Too many decimal places: "${value}"`);
  }

  const wholeWei = BigInt(whole || "0") * WEI_PER_ETH;
  const fractionWei = BigInt(fraction.padEnd(DECIMALS, "0"));
  return wholeWei + fractionWei;
}

export function formatEther(wei: bigint): string {
  const negative = wei < 0n;
  const abs = negative ? -wei : wei;
  const whole = abs / WEI_PER_ETH;
  const fraction = (abs % WEI_PER_ETH).toString().padStart(DECIMALS, "0").replace(/0+$/, "");
  const body = fraction ? `${whole}.${fraction}` : whole.toString();
  return negative ? `-${body}` : body;
}

export function weiToNumber(wei: bigint): number {
  return Number(formatEther(wei));
}

export function ethToWei(eth: number): bigint {
  if (!Number.isFinite(eth) || eth < 0) throw new Error(`Invalid amount: ${eth}`);
  const text = String(eth);
  const decimal = text.includes("e") ? eth.toFixed(DECIMALS) : text;
  const [whole, fraction = ""] = decimal.split(".");
  return parseEther(fraction ? `${whole}.${fraction.slice(0, DECIMALS)}` : whole);
}
