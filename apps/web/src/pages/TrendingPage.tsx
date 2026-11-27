import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { ChevronUp, ChevronDown, Users, TrendingUp, TrendingDown } from "lucide-react";
import { getCoins } from "@/lib/api";
import { formatMarketCap } from "@/lib/utils";
import type { Coin } from "@/types";

export function TrendingPage() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getCoins("trending")
      .then(setCoins)
      .catch(() => setCoins([]))
      .finally(() => setLoaded(true));
  }, []);

  const current = coins[currentIndex];

  const goNext = useCallback(() => {
    setCurrentIndex((i) => (i + 1) % coins.length);
  }, [coins.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex((i) => (i - 1 + coins.length) % coins.length);
  }, [coins.length]);

  if (!current) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        {loaded ? (
          <p className="text-lg text-muted-foreground">No coins yet.</p>
        ) : (
          <NeonSpinner size="sm" />
        )}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center gap-8 md:flex-row md:gap-12">
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        className="z-10 w-full max-w-sm rounded-2xl border border-border bg-card/90 p-6 backdrop-blur-md md:absolute md:left-8 md:top-1/2 md:-translate-y-1/2"
      >
        <h2 className="mb-2 text-3xl text-white">{current.name}</h2>
        <p className="mb-4 text-lg text-muted-foreground">{current.description}</p>
        <div className="flex flex-wrap gap-4 text-lg">
          <span className="text-accent">Market Cap - {formatMarketCap(current.marketCap)}</span>
          <span className="flex items-center gap-1 text-accent">
            Holders - {current.holders}
            <Users className="h-4 w-4" />
          </span>
          <span
            className={`flex items-center gap-1 ${
              (current.priceChange5m ?? current.priceChange15m ?? 0) >= 0
                ? "text-accent"
                : "text-destructive"
            }`}
          >
            {(current.priceChange5m ?? current.priceChange15m ?? 0) >= 0 ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            {(current.priceChange5m ?? current.priceChange15m ?? 0).toFixed(1)}% (5m)
          </span>
        </div>
      </motion.div>

      <div className="flex items-center gap-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -40 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="overflow-hidden rounded-3xl border-2 border-accent shadow-2xl shadow-accent/10"
          >
            <img
              src={current.imageUrl}
              alt={current.name}
              className="h-[50vh] w-auto max-w-[320px] object-cover md:h-[60vh] md:max-w-[400px]"
            />
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-3">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={goPrev}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-accent bg-card text-accent"
          >
            <ChevronUp className="h-6 w-6" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={goNext}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-accent bg-card text-accent"
          >
            <ChevronDown className="h-6 w-6" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
