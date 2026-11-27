import {
  CREATION_FEE_WEI,
  PROTOCOL_FEE_BPS,
  applyBuy,
  applySell,
  createPool,
  quoteBuy,
  quoteSell,
  spotPrice,
  type BuyQuote,
  type PoolReserves,
  type Rng,
  type SellQuote,
  type TradeSide,
} from "@memepad/shared";
import { badRequest, notFound } from "../errors.js";

export interface LedgerTrade {
  id: string;
  txHash: string;
  blockNumber: number;
  coin: string;
  trader: string;
  side: TradeSide;
  ethAmount: bigint;
  coinAmount: bigint;
  price: number;
  timestamp: number;
}

export interface LedgerOptions {
  creationFeeWei?: bigint;
  feeBps?: bigint;
}

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function normalizeAddress(address: string): string {
  if (!ADDRESS_PATTERN.test(address)) throw badRequest(`Invalid address: ${address}`);
  return address.toLowerCase();
}

export function isAddress(value: string): boolean {
  return ADDRESS_PATTERN.test(value);
}

export class Ledger {
  readonly curveAddress: string;
  readonly factoryAddress: string;
  readonly feeRecipient: string;
  readonly creationFeeWei: bigint;
  readonly feeBps: bigint;

  private block = 0;
  private readonly eth = new Map<string, bigint>();
  private readonly holdings = new Map<string, Map<string, bigint>>();
  private readonly pools = new Map<string, PoolReserves>();

  constructor(
    private readonly rng: Rng,
    options: LedgerOptions = {},
  ) {
    this.curveAddress = rng.address();
    this.factoryAddress = rng.address();
    this.feeRecipient = rng.address();
    this.creationFeeWei = options.creationFeeWei ?? CREATION_FEE_WEI;
    this.feeBps = options.feeBps ?? PROTOCOL_FEE_BPS;
  }

  get blockNumber(): number {
    return this.block;
  }

  newAddress(): string {
    return this.rng.address();
  }

  fund(wallet: string, wei: bigint): void {
    const address = normalizeAddress(wallet);
    this.eth.set(address, this.ethBalanceOf(address) + wei);
  }

  ethBalanceOf(wallet: string): bigint {
    return this.eth.get(wallet.toLowerCase()) ?? 0n;
  }

  coinBalanceOf(coin: string, wallet: string): bigint {
    return this.holdings.get(coin.toLowerCase())?.get(wallet.toLowerCase()) ?? 0n;
  }

  coinBalancesOf(wallet: string): Map<string, bigint> {
    const address = wallet.toLowerCase();
    const result = new Map<string, bigint>();
    for (const [coin, balances] of this.holdings) {
      const balance = balances.get(address) ?? 0n;
      if (balance > 0n) result.set(coin, balance);
    }
    return result;
  }

  hasPool(coin: string): boolean {
    return this.pools.has(coin.toLowerCase());
  }

  getPool(coin: string): PoolReserves {
    const pool = this.pools.get(coin.toLowerCase());
    if (!pool) throw notFound("Pool not found");
    return pool;
  }

  holders(coin: string): Array<{ wallet: string; balance: bigint }> {
    const balances = this.holdings.get(coin.toLowerCase());
    if (!balances) return [];
    return [...balances.entries()]
      .filter(([wallet, balance]) => balance > 0n && wallet !== this.curveAddress)
      .map(([wallet, balance]) => ({ wallet, balance }))
      .sort((a, b) => (a.balance === b.balance ? 0 : a.balance > b.balance ? -1 : 1));
  }

  createCoin(creator: string): { address: string; txHash: string; blockNumber: number } {
    const wallet = normalizeAddress(creator);
    this.debit(wallet, this.creationFeeWei, "Insufficient ETH for creation fee");
    this.credit(this.feeRecipient, this.creationFeeWei);

    const address = this.rng.address();
    const pool = createPool();
    this.pools.set(address, pool);
    this.holdings.set(address, new Map([[this.curveAddress, pool.realCoins]]));

    return { address, txHash: this.rng.txHash(), blockNumber: this.nextBlock() };
  }

  quoteBuy(coin: string, ethWei: bigint): BuyQuote {
    return quoteBuy(this.getPool(coin), ethWei, this.feeBps);
  }

  quoteSell(coin: string, coinWei: bigint): SellQuote {
    return quoteSell(this.getPool(coin), coinWei, this.feeBps);
  }

  buy(coin: string, trader: string, ethWei: bigint, timestamp: number): LedgerTrade {
    const address = coin.toLowerCase();
    const wallet = normalizeAddress(trader);
    if (ethWei <= 0n) throw badRequest("Amount must be greater than zero");
    if (this.ethBalanceOf(wallet) < ethWei) throw badRequest("Insufficient ETH balance");

    const { pool, quote } = applyBuy(this.getPool(address), ethWei, this.feeBps);
    this.pools.set(address, pool);
    this.debit(wallet, ethWei, "Insufficient ETH balance");
    this.credit(this.feeRecipient, quote.fee);
    this.moveCoins(address, this.curveAddress, wallet, quote.coinsOut);

    return this.record(address, wallet, "buy", ethWei, quote.coinsOut, pool, timestamp);
  }

  sell(coin: string, trader: string, coinWei: bigint, timestamp: number): LedgerTrade {
    const address = coin.toLowerCase();
    const wallet = normalizeAddress(trader);
    if (coinWei <= 0n) throw badRequest("Amount must be greater than zero");
    if (this.coinBalanceOf(address, wallet) < coinWei) throw badRequest("Insufficient coin balance");

    const { pool, quote } = applySell(this.getPool(address), coinWei, this.feeBps);
    this.pools.set(address, pool);
    this.moveCoins(address, wallet, this.curveAddress, coinWei);
    this.credit(wallet, quote.ethOut);
    this.credit(this.feeRecipient, quote.fee);

    return this.record(address, wallet, "sell", quote.ethOut, coinWei, pool, timestamp);
  }

  private record(
    coin: string,
    trader: string,
    side: TradeSide,
    ethAmount: bigint,
    coinAmount: bigint,
    pool: PoolReserves,
    timestamp: number,
  ): LedgerTrade {
    const txHash = this.rng.txHash();
    return {
      id: txHash,
      txHash,
      blockNumber: this.nextBlock(),
      coin,
      trader,
      side,
      ethAmount,
      coinAmount,
      price: spotPrice(pool),
      timestamp,
    };
  }

  private nextBlock(): number {
    this.block += 1;
    return this.block;
  }

  private credit(wallet: string, wei: bigint): void {
    if (wei <= 0n) return;
    this.eth.set(wallet, this.ethBalanceOf(wallet) + wei);
  }

  private debit(wallet: string, wei: bigint, message: string): void {
    const balance = this.ethBalanceOf(wallet);
    if (balance < wei) throw badRequest(message);
    this.eth.set(wallet, balance - wei);
  }

  private moveCoins(coin: string, from: string, to: string, amount: bigint): void {
    const balances = this.holdings.get(coin);
    if (!balances) throw notFound("Coin not found");
    const fromBalance = balances.get(from) ?? 0n;
    if (fromBalance < amount) throw badRequest("Insufficient coin balance");
    balances.set(from, fromBalance - amount);
    balances.set(to, (balances.get(to) ?? 0n) + amount);
  }
}
