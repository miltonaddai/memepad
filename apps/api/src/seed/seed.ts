import { createRng, ethToWei, formatEther, type Rng } from "@memepad/shared";
import { Ledger } from "../chain/ledger.js";
import { Market, type Clock } from "../services/market.js";
import { Store } from "../store/store.js";
import { COIN_CATALOG, COMMENT_LINES } from "./catalog.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface SeedOptions {
  seed: number;
  clock?: Clock;
  coinCount?: number;
  demoAccounts?: number;
  sampleTraders?: number;
  history?: boolean;
}

type SeedEvent =
  | { at: number; kind: "create"; index: number }
  | { at: number; kind: "trade"; index: number };

function planCreation(rng: Rng, index: number, now: number): number {
  if (index < 2) return now - rng.int(1 * HOUR, 5 * HOUR);
  return now - rng.int(1 * DAY, 12 * DAY);
}

function planTrades(rng: Rng, createdAt: number, now: number, index: number): number[] {
  const count = rng.int(30, 160);
  const span = Math.max(MINUTE, now - createdAt - 10_000);
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    const r = rng.next();
    times.push(createdAt + MINUTE + Math.floor(span * (1 - r * r)));
  }
  if (index % 3 === 0 || index < 2) {
    const burst = rng.int(4, 14);
    for (let i = 0; i < burst; i++) times.push(now - rng.int(10_000, 15 * MINUTE));
  }
  return times.map((t) => Math.min(t, now - 1_000));
}

function runTrade(
  market: Market,
  rng: Rng,
  coin: string,
  at: number,
  allowDemo: boolean,
  scale = 1,
): void {
  const { store, ledger } = market;
  const useDemo = allowDemo && store.accounts.length > 0 && rng.chance(0.08);
  const sampleTrader = useDemo ? rng.pick(store.accounts).address : rng.pick(store.sampleTraders);
  const holding = ledger.coinBalanceOf(coin, sampleTrader);

  try {
    if (holding > 0n && rng.chance(0.42)) {
      const fraction = BigInt(rng.int(20, 100));
      const amount = (holding * fraction) / 100n;
      if (amount > 0n) market.swap(sampleTrader, coin, "sell", formatEther(amount), at);
      return;
    }
    const maxBuy = (useDemo ? 0.3 : 0.6) * scale;
    const ethAmount = ethToWei(Number(rng.float(0.01, Math.max(0.02, maxBuy)).toFixed(4)));
    if (ledger.ethBalanceOf(sampleTrader) > ethAmount) {
      market.swap(sampleTrader, coin, "buy", formatEther(ethAmount), at);
    }
  } catch {
    return;
  }
}

export function createSeededMarket(options: SeedOptions): Market {
  const clock = options.clock ?? Date.now;
  const now = clock();
  const rng = createRng(options.seed);
  const ledger = new Ledger(createRng(options.seed ^ 0x5bd1e995));
  const store = new Store();
  const market = new Market(ledger, store, clock);

  const demoCount = options.demoAccounts ?? 6;
  for (let i = 1; i <= demoCount; i++) {
    const address = ledger.newAddress();
    store.accounts.push({ address, label: `Demo Wallet ${i}` });
    ledger.fund(address, ethToWei(25));
  }

  const sampleTraderCount = options.sampleTraders ?? 24;
  for (let i = 0; i < sampleTraderCount; i++) {
    const address = ledger.newAddress();
    store.sampleTraders.push(address);
    ledger.fund(address, ethToWei(500));
  }

  const catalog = COIN_CATALOG.slice(0, options.coinCount ?? COIN_CATALOG.length);
  const history = options.history ?? true;
  const events: SeedEvent[] = [];
  const createdAt = catalog.map((_, index) => planCreation(rng, index, now));
  const demand = catalog.map(() => rng.float(0.15, 1));

  catalog.forEach((_, index) => {
    events.push({ at: createdAt[index], kind: "create", index });
    if (!history) return;
    for (const at of planTrades(rng, createdAt[index], now, index)) {
      events.push({ at, kind: "trade", index });
    }
  });

  events.sort((a, b) => a.at - b.at || (a.kind === "create" ? -1 : 1));

  const addresses: string[] = [];
  for (const event of events) {
    if (event.kind === "create") {
      const entry = catalog[event.index];
      const devBuy = rng.chance(0.7) ? ethToWei(Number(rng.float(0.05, 1).toFixed(3))) : 0n;
      const coin = market.createCoin({
        name: entry.name,
        symbol: entry.symbol,
        description: entry.description,
        imageUrl: entry.image,
        creator: rng.pick(store.sampleTraders),
        devBuyWei: devBuy,
        createdAt: event.at,
      });
      addresses[event.index] = coin.address;
      continue;
    }
    const coin = addresses[event.index];
    if (coin) runTrade(market, rng, coin, event.at, true, demand[event.index]);
  }

  if (history) {
    addresses.forEach((coin, index) => {
      const commentCount = rng.int(1, 6);
      for (let i = 0; i < commentCount; i++) {
        const author = rng.chance(0.15) ? rng.pick(store.accounts).address : rng.pick(store.sampleTraders);
        const at = rng.int(createdAt[index], now - 1_000);
        market.addComment(coin, author, rng.pick(COMMENT_LINES), at);
      }

      const viewCount = rng.int(0, 60);
      for (let i = 0; i < viewCount; i++) {
        market.recordView(coin, `viewer-${index}-${i}`, now - rng.int(0, DAY - MINUTE));
      }
    });

    const firstDemo = store.accounts[0];
    if (firstDemo) {
      for (const coin of addresses.slice(0, 3)) market.toggleBookmark(firstDemo.address, coin);
    }
  }

  return market;
}

export function simulateTrade(market: Market, rng: Rng): void {
  const coins = [...market.store.coins.keys()];
  if (!coins.length || !market.store.sampleTraders.length) return;
  runTrade(market, rng, rng.pick(coins), market.now(), false, 0.4);
}

export function startSimulator(market: Market, intervalMs: number, seed: number): () => void {
  if (intervalMs <= 0) return () => undefined;
  const rng = createRng(seed + 1);
  const timer = setInterval(() => {
    const trades = rng.int(1, 3);
    for (let i = 0; i < trades; i++) simulateTrade(market, rng);
  }, intervalMs);
  timer.unref?.();
  return () => clearInterval(timer);
}
