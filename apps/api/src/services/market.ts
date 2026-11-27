import { createHash, randomUUID } from "node:crypto";
import {
  APP_NAME,
  CHAIN_ID,
  CHAIN_NAME,
  COIN_SUPPLY,
  NATIVE_SYMBOL,
  computeHotScore,
  computePriceChangePercent,
  computeTrendingScore,
  formatEther,
  initialSpotPrice,
  marketCapFromPrice,
  parseEther,
  progressPercent,
  spotPrice,
  weiToNumber,
  type Coin,
  type CoinComment,
  type CoinHolder,
  type CoinSort,
  type NetworkConfig,
  type SwapQuote,
  type Trade,
  type TradeSide,
  type WalletAccount,
  type WalletBalances,
} from "@memepad/shared";
import { Ledger, isAddress, normalizeAddress, type LedgerTrade } from "../chain/ledger.js";
import { Store, type CoinRecord, type MediaRecord } from "../store/store.js";
import { badRequest, notFound } from "../errors.js";

const MS_5M = 5 * 60_000;
const MS_15M = 15 * 60_000;
const MS_1H = 60 * 60_000;
const MS_24H = 24 * MS_1H;
const LIST_LIMIT = 50;

export type Clock = () => number;

export interface CreateCoinInput {
  name: string;
  symbol: string;
  description: string;
  creator: string;
  image?: MediaRecord;
  imageUrl?: string;
  telegram?: string;
  twitter?: string;
  website?: string;
  devBuyWei?: bigint;
  createdAt?: number;
}

interface CoinMetrics {
  coin: Coin;
  hotScore: number;
  trendingScore: number;
}

function parseAmount(value: string): bigint {
  try {
    return parseEther(value);
  } catch {
    throw badRequest("Invalid amount");
  }
}

function priceAtOrBefore(trades: LedgerTrade[], cutoff: number): number {
  let price = initialSpotPrice();
  for (const trade of trades) {
    if (trade.timestamp > cutoff) break;
    price = trade.price;
  }
  return price;
}

export class Market {
  constructor(
    readonly ledger: Ledger,
    readonly store: Store,
    private readonly clock: Clock = Date.now,
  ) {}

  now(): number {
    return this.clock();
  }

  config(): NetworkConfig {
    return {
      appName: APP_NAME,
      chainName: CHAIN_NAME,
      chainId: CHAIN_ID,
      nativeSymbol: NATIVE_SYMBOL,
      coinSupply: COIN_SUPPLY,
      creationFee: formatEther(this.ledger.creationFeeWei),
      protocolFeeBps: Number(this.ledger.feeBps),
      blockNumber: this.ledger.blockNumber,
    };
  }

  accounts(): WalletAccount[] {
    return this.store.accounts;
  }

  balances(wallet: string): WalletBalances {
    const address = normalizeAddress(wallet);
    const coins: Record<string, string> = {};
    for (const [coin, balance] of this.ledger.coinBalancesOf(address)) {
      coins[coin] = formatEther(balance);
    }
    return { address, eth: formatEther(this.ledger.ethBalanceOf(address)), coins };
  }

  listCoins(sort: CoinSort | string = "all"): Coin[] {
    const metrics = [...this.store.coins.values()].map((record) => this.metrics(record));
    switch (sort) {
      case "hot":
        metrics.sort((a, b) => b.hotScore - a.hotScore);
        break;
      case "trending":
        metrics.sort((a, b) => b.trendingScore - a.trendingScore);
        break;
      default:
        metrics.sort((a, b) => Date.parse(b.coin.createdAt) - Date.parse(a.coin.createdAt));
    }
    return metrics.slice(0, LIST_LIMIT).map((m) => m.coin);
  }

  searchCoins(query: string): Coin[] {
    const q = query.trim().toLowerCase();
    const coins = this.listCoins("all");
    if (!q) return coins;
    return coins.filter(
      (coin) =>
        coin.name.toLowerCase().includes(q) ||
        coin.symbol.toLowerCase().includes(q) ||
        coin.address.includes(q),
    );
  }

  getCoin(address: string): Coin | null {
    if (!isAddress(address)) return null;
    const record = this.store.coins.get(address.toLowerCase());
    return record ? this.metrics(record).coin : null;
  }

  createCoin(input: CreateCoinInput): Coin {
    const creator = normalizeAddress(input.creator);
    const devBuyWei = input.devBuyWei ?? 0n;
    const required = this.ledger.creationFeeWei + devBuyWei;
    if (this.ledger.ethBalanceOf(creator) < required) {
      throw badRequest("Insufficient ETH for creation fee and dev buy");
    }

    const imageUrl = input.image ? this.storeMedia(input.image) : input.imageUrl;
    if (!imageUrl) throw badRequest("Image is required");

    const createdAt = input.createdAt ?? this.now();
    const metadata = {
      name: input.name,
      symbol: input.symbol,
      description: input.description,
      image: imageUrl,
      telegram: input.telegram,
      twitter: input.twitter,
      website: input.website,
    };
    const metadataCid = `bafy${createHash("sha256").update(JSON.stringify(metadata)).digest("hex").slice(0, 52)}`;

    const { address } = this.ledger.createCoin(creator);
    const record: CoinRecord = {
      address,
      name: input.name,
      symbol: input.symbol,
      description: input.description,
      imageUrl,
      metadataCid,
      creator,
      createdAt,
      telegram: input.telegram || undefined,
      twitter: input.twitter || undefined,
      website: input.website || undefined,
    };
    this.store.coins.set(address, record);

    if (devBuyWei > 0n) {
      this.store.addTrade(this.ledger.buy(address, creator, devBuyWei, createdAt));
    }

    return this.metrics(record).coin;
  }

  quote(address: string, side: TradeSide, amount: string): SwapQuote {
    const coin = this.requireCoin(address);
    const amountWei = parseAmount(amount);
    if (side === "buy") {
      const quote = this.ledger.quoteBuy(coin.address, amountWei);
      return {
        side,
        amountIn: formatEther(amountWei),
        amountOut: formatEther(quote.coinsOut),
        fee: formatEther(quote.fee),
      };
    }
    const quote = this.ledger.quoteSell(coin.address, amountWei);
    return {
      side,
      amountIn: formatEther(amountWei),
      amountOut: formatEther(quote.ethOut),
      fee: formatEther(quote.fee),
    };
  }

  swap(
    wallet: string,
    address: string,
    side: TradeSide,
    amount: string,
    timestamp = this.now(),
  ): { trade: Trade; balances: WalletBalances } {
    const coin = this.requireCoin(address);
    const amountWei = parseAmount(amount);
    const ledgerTrade =
      side === "buy"
        ? this.ledger.buy(coin.address, wallet, amountWei, timestamp)
        : this.ledger.sell(coin.address, wallet, amountWei, timestamp);
    this.store.addTrade(ledgerTrade);
    return { trade: this.toTrade(ledgerTrade), balances: this.balances(wallet) };
  }

  trades(wallet?: string): Trade[] {
    const address = wallet ? normalizeAddress(wallet) : null;
    const result: Trade[] = [];
    for (let i = this.store.trades.length - 1; i >= 0 && result.length < LIST_LIMIT; i--) {
      const trade = this.store.trades[i];
      if (address && trade.trader !== address) continue;
      result.push(this.toTrade(trade));
    }
    return result.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }

  holders(address: string, limit = 20): CoinHolder[] {
    const coin = this.requireCoin(address);
    return this.ledger
      .holders(coin.address)
      .slice(0, limit)
      .map(({ wallet, balance }, index) => {
        const amount = weiToNumber(balance);
        return {
          rank: index + 1,
          wallet,
          balance: amount,
          percentage: (amount / COIN_SUPPLY) * 100,
        };
      });
  }

  comments(address: string): CoinComment[] {
    const coin = this.requireCoin(address);
    const list = this.store.comments.get(coin.address) ?? [];
    return [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 100);
  }

  addComment(address: string, wallet: string, body: string, createdAt = this.now()): CoinComment {
    const coin = this.requireCoin(address);
    const trimmed = body.trim();
    if (!trimmed) throw badRequest("Comment cannot be empty");
    const comment: CoinComment = {
      id: randomUUID(),
      coinAddress: coin.address,
      wallet: normalizeAddress(wallet),
      body: trimmed.slice(0, 500),
      createdAt: new Date(createdAt).toISOString(),
    };
    const list = this.store.comments.get(coin.address) ?? [];
    list.push(comment);
    this.store.comments.set(coin.address, list);
    return comment;
  }

  bookmarks(wallet: string): Coin[] {
    const saved = this.store.bookmarks.get(normalizeAddress(wallet));
    if (!saved) return [];
    return [...saved]
      .map((address) => this.store.coins.get(address))
      .filter((record): record is CoinRecord => Boolean(record))
      .map((record) => this.metrics(record).coin);
  }

  toggleBookmark(wallet: string, address: string): boolean {
    const coin = this.requireCoin(address);
    const key = normalizeAddress(wallet);
    const saved = this.store.bookmarks.get(key) ?? new Set<string>();
    this.store.bookmarks.set(key, saved);
    if (saved.has(coin.address)) {
      saved.delete(coin.address);
      return false;
    }
    saved.add(coin.address);
    return true;
  }

  recordView(address: string, viewerKey: string, at = this.now()): boolean {
    const coin = this.requireCoin(address);
    const recent = this.store.views.some(
      (view) => view.coin === coin.address && view.viewerKey === viewerKey && at - view.at < MS_1H,
    );
    if (recent) return false;
    this.store.views.push({ coin: coin.address, viewerKey, at });
    return true;
  }

  storeMedia(media: MediaRecord): string {
    if (!media.mimeType.startsWith("image/")) throw badRequest("Only image uploads are supported");
    const id = randomUUID();
    this.store.media.set(id, media);
    return `/api/media/${id}`;
  }

  getMedia(id: string): MediaRecord | null {
    return this.store.media.get(id) ?? null;
  }

  private requireCoin(address: string): CoinRecord {
    const record = isAddress(address) ? this.store.coins.get(address.toLowerCase()) : undefined;
    if (!record) throw notFound("Coin not found");
    return record;
  }

  private toTrade(trade: LedgerTrade): Trade {
    const coin = this.store.coins.get(trade.coin);
    return {
      id: trade.id,
      coinAddress: trade.coin,
      coinName: coin?.name ?? trade.coin.slice(0, 8),
      coinSymbol: coin?.symbol ?? "",
      coinImage: coin?.imageUrl ?? "",
      trader: trade.trader,
      type: trade.side,
      amountEth: weiToNumber(trade.ethAmount),
      amountCoins: weiToNumber(trade.coinAmount),
      price: trade.price,
      txHash: trade.txHash,
      blockNumber: trade.blockNumber,
      timestamp: new Date(trade.timestamp).toISOString(),
    };
  }

  private metrics(record: CoinRecord): CoinMetrics {
    const now = this.now();
    const pool = this.ledger.getPool(record.address);
    const trades = this.store.coinTrades(record.address);
    const price = spotPrice(pool);

    let volume24h = 0;
    let volume15m = 0;
    let volume5m = 0;
    let tradeCount24h = 0;
    let tradeCount15m = 0;
    for (const trade of trades) {
      const age = now - trade.timestamp;
      if (age > MS_24H || age < 0) continue;
      const eth = weiToNumber(trade.ethAmount);
      volume24h += eth;
      tradeCount24h += 1;
      if (age <= MS_15M) {
        volume15m += eth;
        tradeCount15m += 1;
      }
      if (age <= MS_5M) volume5m += eth;
    }

    const priceChange24h = computePriceChangePercent(price, priceAtOrBefore(trades, now - MS_24H));
    const priceChange15m = computePriceChangePercent(price, priceAtOrBefore(trades, now - MS_15M));
    const priceChange5m = computePriceChangePercent(price, priceAtOrBefore(trades, now - MS_5M));
    const viewCount24h = this.store.views.filter(
      (view) => view.coin === record.address && now - view.at <= MS_24H,
    ).length;
    const holders = this.ledger.holders(record.address).length;
    const createdAt = new Date(record.createdAt).toISOString();

    const coin: Coin = {
      id: record.address,
      address: record.address,
      name: record.name,
      symbol: record.symbol,
      description: record.description,
      imageUrl: record.imageUrl,
      creator: record.creator,
      createdAt,
      telegram: record.telegram,
      twitter: record.twitter,
      website: record.website,
      price,
      marketCap: marketCapFromPrice(price),
      holders,
      volume24h,
      tradeCount24h,
      priceChange24h,
      priceChange5m,
      priceChange15m,
      viewCount24h,
      bondingCurvePercent: progressPercent(pool),
      ethRaised: weiToNumber(pool.realEth),
    };

    return {
      coin,
      hotScore: computeHotScore({ viewCount24h, holders, volume24h, tradeCount24h }),
      trendingScore: computeTrendingScore(
        { priceChange5m, priceChange15m, volume5m, volume15m, tradeCount15m, createdAt },
        now,
      ),
    };
  }
}
