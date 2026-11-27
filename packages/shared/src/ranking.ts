export interface HotScoreInput {
  viewCount24h: number;
  holders: number;
  volume24h: number;
  tradeCount24h?: number;
}

export interface TrendingScoreInput {
  priceChange5m: number;
  priceChange15m: number;
  volume5m: number;
  volume15m: number;
  tradeCount15m: number;
  createdAt: string;
}

export function computeHotScore(coin: HotScoreInput): number {
  return (
    coin.viewCount24h * 10 +
    coin.holders * 5 +
    coin.volume24h * 2 +
    (coin.tradeCount24h ?? 0) * 3
  );
}

export function computeTrendingScore(coin: TrendingScoreInput, now: number = Date.now()): number {
  const avgFiveMinVolume = coin.volume15m / 3;
  const volumeSpike =
    avgFiveMinVolume > 0 ? coin.volume5m / avgFiveMinVolume : coin.volume5m > 0 ? 5 : 0;
  const hoursSinceCreated = (now - new Date(coin.createdAt).getTime()) / (1000 * 60 * 60);
  const recencyBoost = Math.max(0, 6 - hoursSinceCreated) * 4;

  return (
    coin.priceChange5m * 5 +
    coin.priceChange15m * 2 +
    Math.min(volumeSpike, 10) * 30 +
    Math.min(coin.tradeCount15m, 50) * 2 +
    recencyBoost
  );
}

export function computePriceChangePercent(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}
