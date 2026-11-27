import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoinGrid } from "@/components/coins/CoinCard";
import { getCoins } from "@/lib/api";
import type { Coin } from "@/types";

const PAGE_SIZE = 6;

export function HotPage() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    getCoins("hot")
      .then(setCoins)
      .catch(() => setCoins([]))
      .finally(() => setLoading(false));
  }, []);

  const visibleCoins = coins.slice(0, visibleCount);
  const hasMore = visibleCount < coins.length;
  const canCollapse = !loading && coins.length > PAGE_SIZE && visibleCount >= coins.length;

  return (
    <div className="space-y-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center gap-3"
      >
        <img
          src="/assets/fire.svg"
          alt=""
          aria-hidden="true"
          className="h-10 w-10 md:h-12 md:w-12"
        />
        <h1 className="text-4xl text-white md:text-5xl">Hot Coins</h1>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-20">
          <NeonSpinner size="sm" />
        </div>
      ) : (
        <CoinGrid coins={visibleCoins} variant="hot" />
      )}

      <AnimatePresence mode="wait">
        {!loading && (hasMore || canCollapse) && (
          <motion.div
            key={hasMore ? "more" : "collapse"}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="flex justify-center pt-4"
          >
            <Button
              size="lg"
              className="min-w-[280px] text-2xl"
              onClick={() =>
                setVisibleCount(hasMore ? (count) => count + PAGE_SIZE : PAGE_SIZE)
              }
            >
              {hasMore ? "View More" : "Collapse"}
              {hasMore ? <Plus className="h-5 w-5" /> : <Minus className="h-5 w-5" />}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
