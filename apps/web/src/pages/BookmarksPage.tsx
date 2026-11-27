import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { getBookmarks, toggleBookmark } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useWallet } from "@/context/WalletContext";
import { formatMarketCap } from "@/lib/utils";
import type { Coin } from "@/types";

export function BookmarksPage() {
  const { address } = useWallet();
  const { showSuccess, showError } = useToast();
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    if (!address) {
      setCoins([]);
      return;
    }

    setLoading(true);
    try {
      const data = await getBookmarks(address);
      setCoins(data);
    } catch {
      showError("Failed to load bookmarks");
    } finally {
      setLoading(false);
    }
  }, [address, showError]);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const handleUnbookmark = useCallback(
    async (coinAddress: string, coinName: string) => {
      if (!address) return;
      setRemoving(coinAddress);
      try {
        const bookmarked = await toggleBookmark(address, coinAddress);
        if (!bookmarked) {
          setCoins((prev) => prev.filter((t) => t.address !== coinAddress));
          showSuccess(`${coinName} removed from your list`);
        }
      } catch {
        showError("Failed to remove bookmark");
      } finally {
        setRemoving(null);
      }
    },
    [address, showError, showSuccess],
  );

  return (
    <div className="mt-8 space-y-8 md:mt-10">
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center text-4xl text-white md:text-5xl"
      >
        BOOKMARKS
      </motion.h1>

      {loading || !address ? (
        <div className="flex justify-center py-16">
          <NeonSpinner size="sm" />
        </div>
      ) : coins.length === 0 ? (
        <div className="space-y-3 text-center">
          <p className="text-muted-foreground">No bookmarks yet.</p>
          <p className="text-sm text-muted-foreground">
            Hover a coin image and click <span className="text-accent">Add to list</span> to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {coins.map((coin, i) => (
            <motion.div
              key={coin.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.06 }}
              className="relative"
            >
              <Link
                to={`/coin/${coin.address}`}
                className="group relative block overflow-hidden rounded-2xl transition-transform duration-200 hover:scale-[1.03]"
              >
                <img
                  src={coin.imageUrl}
                  alt={coin.name}
                  className="aspect-square w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-black/20 opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 pb-3 pt-8 md:px-4 md:pb-4 md:pt-10">
                  <h3 className="text-lg text-white md:text-xl">{coin.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-white/90 md:text-base">
                    {coin.description}
                  </p>
                  <p className="mt-2 text-base text-accent md:text-lg">
                    Market Cap - {formatMarketCap(coin.marketCap)}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                aria-label={`Remove ${coin.name} from bookmarks`}
                disabled={removing === coin.address}
                onClick={() => handleUnbookmark(coin.address, coin.name)}
                className="absolute right-2 top-2 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded bg-accent transition-transform hover:scale-110 disabled:opacity-60"
              >
                <Check className="h-4 w-4 text-black" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
