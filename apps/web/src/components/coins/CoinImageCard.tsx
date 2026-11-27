import { useCallback, useEffect, useState } from "react";
import { Check, ListPlus } from "lucide-react";
import { getBookmarks, toggleBookmark } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useWallet } from "@/context/WalletContext";
import { cn } from "@/lib/utils";

interface CoinImageCardProps {
  coinAddress: string;
  coinName: string;
  coinImage: string;
  coinSymbol: string;
}

export function CoinImageCard({
  coinAddress,
  coinName,
  coinImage,
  coinSymbol,
}: CoinImageCardProps) {
  const { address } = useWallet();
  const { showSuccess, showError } = useToast();
  const [bookmarked, setBookmarked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!address) {
      setBookmarked(false);
      return;
    }

    let cancelled = false;
    setChecking(true);

    getBookmarks(address)
      .catch(() => [])
      .then((coins) => {
        if (cancelled) return;
        setBookmarked(
          coins.some((coin) => coin.address.toLowerCase() === coinAddress.toLowerCase()),
        );
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [address, coinAddress]);

  const handleToggleBookmark = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      if (!address) return;

      setSaving(true);
      try {
        const added = await toggleBookmark(address, coinAddress);
        setBookmarked(added);
        showSuccess(
          added ? `${coinName} added to your list` : `${coinName} removed from your list`,
        );
      } catch {
        showError("Failed to update your list");
      } finally {
        setSaving(false);
      }
    },
    [address, showError, showSuccess, coinAddress, coinName],
  );

  return (
    <>
      <div className="group relative overflow-hidden rounded-2xl">
        <img
          src={coinImage}
          alt={coinSymbol}
          className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />

        <div
          className="pointer-events-none absolute inset-0 bg-black/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          aria-hidden
        />

        <button
          type="button"
          onClick={handleToggleBookmark}
          disabled={saving || checking || !address}
          className={cn(
            "absolute right-3 top-3 z-10 flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200",
            "opacity-0 group-hover:opacity-100",
            bookmarked
              ? "bg-accent text-black hover:bg-accent/90"
              : "bg-black/70 text-white hover:bg-black/85",
            (saving || checking) && "cursor-wait opacity-80",
          )}
        >
          {bookmarked ? (
            <>
              <Check className="h-4 w-4" />
              On list
            </>
          ) : (
            <>
              <ListPlus className="h-4 w-4" />
              Add to list
            </>
          )}
        </button>
      </div>
    </>
  );
}
