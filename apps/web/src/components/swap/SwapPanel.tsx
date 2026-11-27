import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CoinImageCard } from "@/components/coins/CoinImageCard";
import { useWalletCoinBalance } from "@/components/coins/WalletCoinBalance";
import { useWallet } from "@/context/WalletContext";
import { useToast } from "@/context/ToastContext";
import { getQuote, swap } from "@/lib/api";
import { cn, formatAmount, percentOf, toWei, trimDecimals } from "@/lib/utils";
import type { TradeSide } from "@/types";

interface SwapPanelProps {
  coinAddress: string;
  coinName: string;
  coinSymbol: string;
  coinImage: string;
  onTrade?: () => void;
}

const AMOUNT_PRESETS = [
  { label: "25%", percent: 25 },
  { label: "50%", percent: 50 },
  { label: "75%", percent: 75 },
  { label: "Max", percent: 100 },
] as const;

const QUOTE_DEBOUNCE_MS = 250;

export function SwapPanel({ coinAddress, coinName, coinSymbol, coinImage, onTrade }: SwapPanelProps) {
  const { address, ethBalance, applyBalances } = useWallet();
  const { raw: coinBalance } = useWalletCoinBalance(coinAddress);
  const { showSuccess, showError } = useToast();
  const [direction, setDirection] = useState<TradeSide>("buy");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [swapping, setSwapping] = useState(false);

  const amountWei = toWei(fromAmount);
  const hasAmount = amountWei > 0n;

  useEffect(() => {
    if (!hasAmount) {
      setToAmount("");
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      getQuote(coinAddress, direction, fromAmount)
        .then((quote) => {
          if (!cancelled) setToAmount(trimDecimals(quote.amountOut));
        })
        .catch(() => {
          if (!cancelled) setToAmount("");
        });
    }, QUOTE_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [coinAddress, direction, fromAmount, hasAmount]);

  const setAmountPercent = useCallback(
    (percent: number, mode: TradeSide = direction) => {
      setFromAmount(percentOf(mode === "buy" ? ethBalance : coinBalance, percent));
    },
    [coinBalance, direction, ethBalance],
  );

  const handleSwap = useCallback(async () => {
    if (!address || !hasAmount) return;

    const available = toWei(direction === "buy" ? ethBalance : coinBalance);
    if (amountWei > available) {
      showError(direction === "buy" ? "Insufficient ETH balance." : `Insufficient ${coinSymbol} balance.`);
      return;
    }

    setSwapping(true);
    try {
      const { trade, balances } = await swap({
        wallet: address,
        coinAddress,
        side: direction,
        amount: fromAmount,
      });
      applyBalances(balances);
      setFromAmount("");
      setToAmount("");

      if (trade.type === "buy") {
        showSuccess(`Bought ${formatAmount(trade.amountCoins, 2)} ${coinSymbol} successfully!`);
      } else {
        showSuccess(
          `Sold ${formatAmount(trade.amountCoins, 2)} ${coinSymbol} for ${formatAmount(trade.amountEth)} ETH!`,
        );
      }
      onTrade?.();
    } catch (error) {
      showError(error instanceof Error ? error.message : "Swap failed. Please try again.");
    } finally {
      setSwapping(false);
    }
  }, [
    address,
    amountWei,
    applyBalances,
    coinAddress,
    coinBalance,
    coinSymbol,
    direction,
    ethBalance,
    fromAmount,
    hasAmount,
    onTrade,
    showError,
    showSuccess,
  ]);

  const swapLabel = swapping ? "Swapping..." : "SWAP";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-6"
      >
        <CoinImageCard
          coinAddress={coinAddress}
          coinName={coinName}
          coinSymbol={coinSymbol}
          coinImage={coinImage}
        />

        <div className="flex gap-2">
          <Button
            variant="outline"
            className={cn(
              "flex-1",
              direction === "buy"
                ? "border-[#32CD32] bg-[#32CD32] text-black hover:bg-[#2db82d] hover:text-black"
                : "border-[#32CD32] text-[#32CD32] hover:bg-[#32CD32]/10",
            )}
            onClick={() => {
              setDirection("buy");
              setFromAmount("");
              setToAmount("");
            }}
            disabled={!address}
          >
            Buy
          </Button>
          <Button
            variant={direction === "sell" ? "destructive" : "outline"}
            className={cn(
              "flex-1",
              direction !== "sell" &&
                "border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive",
            )}
            onClick={() => {
              setDirection("sell");
              setAmountPercent(100, "sell");
              setToAmount("");
            }}
            disabled={!address}
          >
            Sell
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="relative">
            <Input
              type="number"
              placeholder="0.0"
              aria-label={direction === "buy" ? "ETH amount" : `${coinSymbol} amount`}
              value={fromAmount}
              onChange={(e) => setFromAmount(e.target.value)}
              className="pr-24 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              disabled={!address || swapping}
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xl text-white">
              {direction === "buy" ? "ETH" : coinSymbol}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <ArrowDownUp className="ml-14 h-5 w-5 shrink-0 text-muted-foreground md:ml-20" aria-hidden />
            <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
              {AMOUNT_PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 min-w-[3rem] border-border px-2.5 text-sm text-muted-foreground hover:border-accent hover:text-accent"
                  onClick={() => setAmountPercent(preset.percent)}
                  disabled={!address || swapping}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Input
              type="text"
              placeholder="0.0"
              aria-label="Estimated amount received"
              readOnly
              value={toAmount}
              className="pr-24"
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xl text-white">
              {direction === "buy" ? coinSymbol : "ETH"}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            size="lg"
            className="w-full text-2xl"
            onClick={() => void handleSwap()}
            disabled={swapping || !address || !hasAmount}
          >
            {swapLabel}
            <ArrowDownUp className="h-5 w-5" />
          </Button>
        </motion.div>
      </motion.div>
    </>
  );
}
