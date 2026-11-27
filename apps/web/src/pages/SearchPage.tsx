import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search as SearchIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { searchCoins } from "@/lib/api";
import { formatMarketCap } from "@/lib/utils";
import type { Coin } from "@/types";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const [coins, setCoins] = useState<Coin[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchCoins(query)
        .then(setCoins)
        .catch(() => setCoins([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="mt-8 space-y-8 md:mt-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mx-auto max-w-2xl"
      >
        <Input
          placeholder="Start typing here to search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-14 rounded-full border-border bg-muted pl-6 pr-14 text-xl"
        />
        <SearchIcon className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-white" />
      </motion.div>

      <div className="columns-2 gap-4 space-y-4 md:columns-3 lg:columns-4">
        {coins.map((coin, i) => (
          <motion.div
            key={coin.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className="break-inside-avoid"
          >
            <Link
              to={`/coin/${coin.address}`}
              className="group relative block overflow-hidden rounded-2xl border-2 border-accent transition-transform duration-200 hover:scale-[1.03]"
            >
              <img
                src={coin.imageUrl}
                alt={coin.name}
                className="w-full object-cover"
                style={{ aspectRatio: i % 3 === 0 ? "3/4" : i % 2 === 0 ? "1/1" : "4/5" }}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pb-4 pt-10">
                <h3 className="text-xl text-white">{coin.name}</h3>
                <p className="mt-1 line-clamp-2 text-base text-white/90">{coin.description}</p>
                <p className="mt-2 text-lg text-accent">
                  Market Cap - {formatMarketCap(coin.marketCap)}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
