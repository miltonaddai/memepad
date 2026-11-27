import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { getTrades } from "@/lib/api";
import { useWallet } from "@/context/WalletContext";
import { shortenAddress } from "@/lib/utils";
import type { Trade } from "@/types";

function formatTradeTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatEthAmount(value: number): string {
  if (value === 0) return "0";
  if (value < 0.0001) return "<0.0001";
  return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export function HistoryPage() {
  const { address } = useWallet();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!address) {
      setTrades([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    getTrades(address)
      .then((data) => {
        if (!cancelled) setTrades(data);
      })
      .catch(() => {
        if (!cancelled) setTrades([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [address]);

  return (
    <div className="mt-8 space-y-8 md:mt-10">
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center text-4xl text-white md:text-5xl"
      >
        HISTORY
      </motion.h1>

      {loading || !address ? (
        <div className="flex justify-center py-16">
          <NeonSpinner size="sm" />
        </div>
      ) : trades.length === 0 ? (
        <p className="text-center text-muted-foreground">No trades yet. Buy or sell a coin to see activity here.</p>
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          {trades.map((trade, i) => (
            <motion.div
              key={trade.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 md:gap-6 md:p-5"
            >
              <Link to={`/coin/${trade.coinAddress}`} className="shrink-0">
                <img
                  src={trade.coinImage}
                  alt={trade.coinName}
                  className="h-14 w-14 rounded-xl object-cover transition-transform hover:scale-105 md:h-16 md:w-16"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <p className="text-lg text-white md:text-xl">
                  You {trade.type === "buy" ? "bought" : "sold"}{" "}
                  <span className="text-white">{formatEthAmount(trade.amountEth)} ETH</span>{" "}
                  <Link to={`/coin/${trade.coinAddress}`} className="text-accent hover:underline">
                    {trade.coinName || trade.coinSymbol}
                  </Link>
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  {trade.timestamp ? <span>{formatTradeTime(trade.timestamp)}</span> : null}
                  {trade.txHash ? (
                    <span className="font-mono" title={trade.txHash}>
                      {shortenAddress(trade.txHash, 6)}
                    </span>
                  ) : null}
                </div>
              </div>

              {trade.type === "buy" ? (
                <ArrowUp className="h-6 w-6 shrink-0 text-accent" />
              ) : (
                <ArrowDown className="h-6 w-6 shrink-0 text-destructive" />
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
