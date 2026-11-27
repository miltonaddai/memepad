export type TradeSide = "buy" | "sell";
export type CoinSort = "all" | "hot" | "trending";

export interface Coin {
  id: string;
  address: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  creator: string;
  createdAt: string;
  telegram?: string;
  twitter?: string;
  website?: string;
  price: number;
  marketCap: number;
  holders: number;
  volume24h: number;
  tradeCount24h: number;
  priceChange24h: number;
  priceChange5m: number;
  priceChange15m: number;
  viewCount24h: number;
  bondingCurvePercent: number;
  ethRaised: number;
}

export interface Trade {
  id: string;
  coinAddress: string;
  coinName: string;
  coinSymbol: string;
  coinImage: string;
  trader: string;
  type: TradeSide;
  amountEth: number;
  amountCoins: number;
  price: number;
  txHash: string;
  blockNumber: number;
  timestamp: string;
}

export interface CoinHolder {
  rank: number;
  wallet: string;
  balance: number;
  percentage: number;
}

export interface CoinComment {
  id: string;
  coinAddress: string;
  wallet: string;
  body: string;
  createdAt: string;
}

export interface WalletAccount {
  address: string;
  label: string;
}

export interface WalletBalances {
  address: string;
  eth: string;
  coins: Record<string, string>;
}

export interface SwapQuote {
  side: TradeSide;
  amountIn: string;
  amountOut: string;
  fee: string;
}

export interface NetworkConfig {
  appName: string;
  chainName: string;
  chainId: number;
  nativeSymbol: string;
  coinSupply: number;
  creationFee: string;
  protocolFeeBps: number;
  blockNumber: number;
}
