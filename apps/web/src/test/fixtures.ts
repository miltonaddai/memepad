import type { Coin, NetworkConfig, WalletAccount, WalletBalances } from "@/types";

export const ACCOUNTS: WalletAccount[] = [
  { address: "0x1111111111111111111111111111111111111111", label: "Demo Wallet 1" },
  { address: "0x2222222222222222222222222222222222222222", label: "Demo Wallet 2" },
];

export const NETWORK: NetworkConfig = {
  appName: "Memepad",
  chainName: "Memepad Devnet",
  chainId: 31337,
  nativeSymbol: "ETH",
  coinSupply: 1_000_000_000,
  creationFee: "0.0001",
  protocolFeeBps: 100,
  blockNumber: 1,
};

export const COIN: Coin = {
  id: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  address: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  name: "Test Frog",
  symbol: "TFROG",
  description: "A frog for testing.",
  imageUrl: "/assets/placeholder-1.jpg",
  creator: ACCOUNTS[1].address,
  createdAt: "2026-01-01T00:00:00.000Z",
  price: 0.00000002,
  marketCap: 20,
  holders: 3,
  volume24h: 1.5,
  tradeCount24h: 4,
  priceChange24h: 5,
  priceChange5m: 1,
  priceChange15m: 2,
  viewCount24h: 10,
  bondingCurvePercent: 12.5,
  ethRaised: 2.25,
};

export function balancesFor(address: string, eth = "25", coins: Record<string, string> = {}): WalletBalances {
  return { address, eth, coins };
}
