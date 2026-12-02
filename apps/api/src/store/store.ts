import type { CoinComment, WalletAccount } from "@memepad/shared";
import type { LedgerTrade } from "../chain/ledger.js";

export interface CoinRecord {
  address: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  metadataCid: string;
  creator: string;
  createdAt: number;
  telegram?: string;
  twitter?: string;
  website?: string;
}

export interface ViewRecord {
  coin: string;
  viewerKey: string;
  at: number;
}

export interface MediaRecord {
  data: Buffer;
  mimeType: string;
}

export class Store {
  readonly coins = new Map<string, CoinRecord>();
  readonly trades: LedgerTrade[] = [];
  readonly tradesByCoin = new Map<string, LedgerTrade[]>();
  readonly comments = new Map<string, CoinComment[]>();
  readonly bookmarks = new Map<string, Set<string>>();
  readonly views: ViewRecord[] = [];
  readonly media = new Map<string, MediaRecord>();
  readonly accounts: WalletAccount[] = [];
  readonly sampleTraders: string[] = [];

  addTrade(trade: LedgerTrade): void {
    this.trades.push(trade);
    const list = this.tradesByCoin.get(trade.coin) ?? [];
    list.push(trade);
    this.tradesByCoin.set(trade.coin, list);
  }

  coinTrades(coin: string): LedgerTrade[] {
    return this.tradesByCoin.get(coin.toLowerCase()) ?? [];
  }
}
