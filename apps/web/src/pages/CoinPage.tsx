import { useCallback, useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { SwapPanel } from "@/components/swap/SwapPanel";
import { BondingCurveProgress } from "@/components/coins/BondingCurveProgress";
import { CoinStats } from "@/components/coins/CoinStats";
import { CopyAddress } from "@/components/coins/CopyAddress";
import { WalletCoinBalance } from "@/components/coins/WalletCoinBalance";
import { CoinCommunitySection } from "@/components/coins/CoinCommunitySection";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { getCoin, recordCoinView } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Coin } from "@/types";

interface CoinPageLocationState {
  coin?: Coin;
}

const REFRESH_MS = 10_000;

export function CoinPage() {
  const { address } = useParams<{ address: string }>();
  const location = useLocation();
  const initialCoin = (location.state as CoinPageLocationState | null)?.coin ?? null;
  const [coin, setCoin] = useState<Coin | null>(initialCoin);
  const [loading, setLoading] = useState(!initialCoin);
  const [missing, setMissing] = useState(false);

  const loadCoin = useCallback(async () => {
    if (!address) return;
    try {
      const fetched = await getCoin(address);
      if (fetched) {
        setCoin(fetched);
        setMissing(false);
      } else {
        setMissing(true);
      }
    } catch {
      // Keep the last known state on transient errors.
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    if (!address) return;
    void loadCoin();
    void recordCoinView(address);
    const timer = window.setInterval(() => void loadCoin(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [address, loadCoin]);

  if (!coin) {
    return (
      <div className="mt-8 flex min-h-[60vh] flex-col items-center justify-center md:mt-10">
        {loading || !missing ? (
          <NeonSpinner size="md" label="Loading coin..." />
        ) : (
          <p className="text-xl text-muted-foreground">Coin not found.</p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-8 md:mt-10">
      <div className="grid gap-8 lg:grid-cols-5">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="order-1 lg:col-start-4 lg:col-span-2 lg:row-start-1"
        >
          <h1 className="text-3xl text-white md:text-4xl">{coin.name}</h1>
          <WalletCoinBalance coinAddress={coin.address} symbol={coin.symbol} className="mt-2" />
          <BondingCurveProgress
            percent={coin.bondingCurvePercent}
            ethRaised={coin.ethRaised}
            className="mt-4"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="order-2 lg:col-start-4 lg:col-span-2 lg:row-start-2"
        >
          <SwapPanel
            coinAddress={coin.address}
            coinName={coin.name}
            coinSymbol={coin.symbol}
            coinImage={coin.imageUrl}
            onTrade={() => void loadCoin()}
          />
        </motion.div>

        <div className="order-3 flex flex-col gap-6 lg:col-span-3 lg:col-start-1 lg:row-start-2">
          <CoinStats coin={coin} />

          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-2xl border border-border bg-card p-5 md:p-6"
          >
            <h2 className="mb-3 text-2xl text-white">About</h2>

            {coin.description ? (
              <p className="whitespace-pre-wrap text-lg leading-relaxed text-muted-foreground">
                {coin.description}
              </p>
            ) : null}

            <div
              className={cn(
                "flex flex-row flex-wrap items-center gap-x-8 gap-y-3",
                coin.description && "mt-5",
              )}
            >
              <div className="flex min-w-0 flex-row flex-wrap items-center gap-2">
                <span className="shrink-0 text-base text-muted-foreground">Dev wallet</span>
                <CopyAddress
                  address={coin.creator}
                  copiedMessage="Dev wallet copied"
                  ariaLabel="Copy dev wallet address"
                />
              </div>
              <div className="flex flex-row items-center gap-2">
                <span className="text-base text-muted-foreground">Holders</span>
                <span className="text-lg text-white">{coin.holders.toLocaleString()}</span>
              </div>
            </div>

            {(coin.telegram || coin.twitter || coin.website) && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
                {[
                  { href: coin.website, label: "Website" },
                  { href: coin.telegram, label: "Telegram" },
                  { href: coin.twitter, label: "X" },
                ]
                  .filter((link) => link.href)
                  .map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-lg text-accent transition-opacity hover:opacity-80"
                    >
                      {link.label}
                    </a>
                  ))}
              </div>
            )}
          </motion.section>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <CoinCommunitySection coinAddress={coin.address} coinSymbol={coin.symbol} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
