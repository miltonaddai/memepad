import { motion } from "framer-motion";
import { COIN_SUPPLY } from "@memepad/shared";
import { CopyAddress } from "@/components/coins/CopyAddress";
import { cn, formatAmount, formatMarketCap } from "@/lib/utils";
import type { Coin } from "@/types";

interface CoinStatsProps {
  coin: Coin;
}

export function CoinStats({ coin }: CoinStatsProps) {
  const isUp = coin.priceChange24h >= 0;

  const stats = [
    { label: "Market cap", value: formatMarketCap(coin.marketCap) },
    { label: "24h volume", value: `${formatAmount(coin.volume24h) ?? "0"} ETH` },
    { label: "24h trades", value: coin.tradeCount24h.toLocaleString() },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border border-border bg-card p-4 md:p-6"
    >
      <div className="mb-4 space-y-2 border-b border-border pb-4">
        <p className="text-lg">
          <span className="text-muted-foreground">Total supply: </span>
          <span className="text-accent">
            {COIN_SUPPLY.toLocaleString()} {coin.symbol}
          </span>
        </p>
        <CopyAddress
          address={coin.address}
          copiedMessage="Contract address copied"
          ariaLabel="Copy contract address"
        />
      </div>

      <div className="mb-5">
        <p className="text-lg text-muted-foreground">{coin.symbol}/ETH · Price</p>
        <p className={cn("text-2xl", isUp ? "text-accent" : "text-destructive")}>
          {coin.price.toFixed(10)} ETH
          <span className="ml-2 text-lg">
            {isUp ? "+" : ""}
            {coin.priceChange24h.toFixed(2)}% (24h)
          </span>
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border/70 bg-muted/30 p-3">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 text-xl text-white">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </motion.section>
  );
}
