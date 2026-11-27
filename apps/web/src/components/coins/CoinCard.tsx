import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { COIN_SUPPLY } from "@memepad/shared";
import type { Coin } from "@/types";
import { formatMarketCap, formatCoinSupply, cn } from "@/lib/utils";

interface CoinCardProps {
  coin: Coin;
  variant?: "list" | "grid" | "hot";
  index?: number;
}

export function CoinCard({ coin, variant = "list", index = 0 }: CoinCardProps) {
  if (variant === "hot") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: index * 0.08, duration: 0.3 }}
      >
        <motion.div initial="rest" whileHover="hover" animate="rest">
          <Link to={`/coin/${coin.address}`} className="flex flex-col items-center gap-4">
            <motion.div
              className="rounded-full border-4 border-solid p-1"
              variants={{
                rest: { borderColor: "#333333" },
                hover: { borderColor: "#D5FD51" },
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              style={{ borderColor: "#333333" }}
            >
              <img
                src={coin.imageUrl}
                alt={coin.name}
                className="h-64 w-64 rounded-full object-cover md:h-80 md:w-80"
              />
            </motion.div>
            <span className="text-2xl text-white md:text-3xl">{coin.name}</span>
            <span className="text-lg text-muted-foreground md:text-xl">
              {formatCoinSupply(COIN_SUPPLY)} supply
            </span>
            <span className="text-xl text-accent md:text-2xl">
              Market Cap - {formatMarketCap(coin.marketCap)}
            </span>
          </Link>
        </motion.div>
      </motion.div>
    );
  }

  if (variant === "grid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.06, duration: 0.3 }}
      >
        <Link
          to={`/coin/${coin.address}`}
          className="group block overflow-hidden rounded-2xl border-2 border-accent transition-transform duration-200 hover:scale-[1.02]"
        >
          <img src={coin.imageUrl} alt={coin.name} className="aspect-square w-full object-cover" />
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.3, delay: index * 0.06 } }}
      exit={{ opacity: 0, y: 16, transition: { duration: 0.25 } }}
    >
      <Link
        to={`/coin/${coin.address}`}
        className="group flex h-full min-h-[148px] gap-4 rounded-2xl border border-border bg-black p-5 transition-colors hover:border-muted-foreground/40 md:min-h-[168px] md:gap-5 md:p-6"
      >
        <img
          src={coin.imageUrl}
          alt={coin.name}
          className="h-20 w-20 shrink-0 rounded-full object-cover md:h-24 md:w-24"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="text-xl text-white md:text-2xl">{coin.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">
            {formatCoinSupply(COIN_SUPPLY)} total supply
          </p>
          <p className="mt-2 line-clamp-3 text-base leading-snug text-white md:text-lg">
            {coin.description}
          </p>
          <span className="mt-auto self-end pt-3 text-base text-accent md:text-lg">
            Market Cap - {formatMarketCap(coin.marketCap)}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

interface CoinGridProps {
  coins: Coin[];
  variant?: "list" | "grid" | "hot";
  className?: string;
}

export function CoinGrid({ coins, variant = "list", className }: CoinGridProps) {
  return (
    <div
      className={cn(
        variant === "hot" && "grid grid-cols-1 gap-10 min-[520px]:grid-cols-2 lg:grid-cols-3 lg:gap-12",
        variant === "grid" && "columns-2 gap-4 space-y-4 md:columns-3",
        variant === "list" && "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      <AnimatePresence mode="popLayout">
        {coins.map((coin, i) => (
          <CoinCard key={coin.id} coin={coin} variant={variant} index={i} />
        ))}
      </AnimatePresence>
    </div>
  );
}
