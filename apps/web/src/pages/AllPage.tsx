import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoinGrid } from "@/components/coins/CoinCard";
import { getCoins } from "@/lib/api";
import type { Coin } from "@/types";

const PAGE_SIZE = 6;

export function AllPage() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    getCoins("all")
      .then(setCoins)
      .catch(() => setCoins([]))
      .finally(() => setLoading(false));
  }, []);

  const visibleCoins = coins.slice(0, visibleCount);
  const hasMore = visibleCount < coins.length;
  const canCollapse = !loading && coins.length > PAGE_SIZE && visibleCount >= coins.length;

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden"
      >
        <img
          src="/assets/memes-banner.jpg"
          alt="Memepad banner"
          className="h-44 w-full object-cover md:h-64 lg:h-72"
        />
        <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-20">
          <NeonSpinner size="sm" />
        </div>
      ) : (
        <CoinGrid coins={visibleCoins} variant="list" />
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
