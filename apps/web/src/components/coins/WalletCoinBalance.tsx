import { useWallet } from "@/context/WalletContext";
import { cn, formatAmount } from "@/lib/utils";

export function useWalletCoinBalance(coinAddress: string) {
  const { balances, isBalanceLoading } = useWallet();
  const raw = balances?.coins[coinAddress.toLowerCase()] ?? (balances ? "0" : null);

  return {
    raw,
    formatted: formatAmount(raw),
    isLoading: isBalanceLoading,
  };
}

interface WalletCoinBalanceProps {
  coinAddress: string;
  symbol: string;
  className?: string;
}

export function WalletCoinBalance({ coinAddress, symbol, className }: WalletCoinBalanceProps) {
  const { formatted, isLoading } = useWalletCoinBalance(coinAddress);

  return (
    <p className={cn("text-base", className)}>
      <span className="text-muted-foreground">Your balance: </span>
      <span className="text-accent">
        {formatted ?? (isLoading ? "…" : "0")} {symbol}
      </span>
    </p>
  );
}
