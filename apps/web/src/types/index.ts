export type {
  Coin,
  CoinComment,
  CoinHolder,
  CoinSort,
  NetworkConfig,
  SwapQuote,
  Trade,
  TradeSide,
  WalletAccount,
  WalletBalances,
} from "@memepad/shared";

export interface CreateCoinPayload {
  name: string;
  symbol: string;
  description: string;
  image: File;
  creator: string;
  devBuy?: string;
  telegram?: string;
  twitter?: string;
  website?: string;
}
