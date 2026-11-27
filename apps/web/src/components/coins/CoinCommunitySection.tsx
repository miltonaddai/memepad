import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NeonSpinner } from "@/components/ui/NeonSpinner";
import { getCoinComments, getCoinHolders, postCoinComment } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useWallet } from "@/context/WalletContext";
import { cn, formatCoinSupply, shortenAddress } from "@/lib/utils";
import type { CoinComment, CoinHolder } from "@/types";

type CommunityTab = "holders" | "comments";

interface CoinCommunitySectionProps {
  coinAddress: string;
  coinSymbol: string;
}

function formatCommentTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function CoinCommunitySection({ coinAddress, coinSymbol }: CoinCommunitySectionProps) {
  const { address } = useWallet();
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<CommunityTab>("holders");
  const [holders, setHolders] = useState<CoinHolder[]>([]);
  const [comments, setComments] = useState<CoinComment[]>([]);
  const [loadingHolders, setLoadingHolders] = useState(true);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentBody, setCommentBody] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingHolders(true);
    getCoinHolders(coinAddress)
      .catch(() => [] as CoinHolder[])
      .then((data) => {
        if (!cancelled) setHolders(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingHolders(false);
      });
    return () => {
      cancelled = true;
    };
  }, [coinAddress]);

  useEffect(() => {
    let cancelled = false;
    setLoadingComments(true);
    getCoinComments(coinAddress)
      .catch(() => [] as CoinComment[])
      .then((data) => {
        if (!cancelled) setComments(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingComments(false);
      });
    return () => {
      cancelled = true;
    };
  }, [coinAddress]);

  const handlePostComment = useCallback(async () => {
    if (!address) return;

    const trimmed = commentBody.trim();
    if (!trimmed) return;

    setPosting(true);
    try {
      const comment = await postCoinComment(coinAddress, address, trimmed);
      setComments((prev) => [comment, ...prev]);
      setCommentBody("");
      showSuccess("Comment posted");
    } catch {
      showError("Failed to post comment");
    } finally {
      setPosting(false);
    }
  }, [address, commentBody, showError, showSuccess, coinAddress]);

  const tabs: { id: CommunityTab; label: string }[] = [
    { id: "holders", label: "Holders" },
    { id: "comments", label: "Comments" },
  ];

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="mb-5 flex gap-2 border-b border-border pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "cursor-pointer rounded-lg px-4 py-2 text-base font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-accent text-black"
                  : "text-muted-foreground hover:bg-muted hover:text-white",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "holders" ? (
          <div className="space-y-3">
            {loadingHolders ? (
              <div className="flex justify-center py-10">
                <NeonSpinner size="sm" />
              </div>
            ) : holders.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                No holder data yet. Trades will populate this list.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[320px] text-left text-base">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">#</th>
                      <th className="pb-3 pr-4 font-medium">Wallet</th>
                      <th className="pb-3 pr-4 font-medium">Balance</th>
                      <th className="pb-3 font-medium text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holders.map((holder) => (
                      <tr key={holder.wallet} className="border-b border-border/60 last:border-0">
                        <td className="py-3 pr-4 text-muted-foreground">{holder.rank}</td>
                        <td className="py-3 pr-4">
                          <span className="text-accent font-mono">
                            {shortenAddress(holder.wallet, 6)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-white">
                          {formatCoinSupply(holder.balance)} {coinSymbol}
                        </td>
                        <td className="py-3 text-right text-white">
                          {holder.percentage < 0.01
                            ? "<0.01%"
                            : `${holder.percentage.toFixed(2)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-3">
              <Textarea
                placeholder="Share your thoughts on this coin..."
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                disabled={!address || posting}
                maxLength={500}
                className="min-h-[100px] resize-none"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{commentBody.length}/500</span>
                <Button
                  onClick={handlePostComment}
                  disabled={posting || !commentBody.trim()}
                >
                  {posting ? "Posting..." : "Post comment"}
                </Button>
              </div>
            </div>

            {loadingComments ? (
              <div className="flex justify-center py-10">
                <NeonSpinner size="sm" />
              </div>
            ) : comments.length === 0 ? (
              <p className="py-4 text-center text-muted-foreground">No comments yet. Be the first.</p>
            ) : (
              <div className="space-y-4 border-t border-border pt-5">
                {comments.map((comment) => (
                  <article
                    key={comment.id}
                    className="rounded-xl border border-border/70 bg-muted/30 p-4"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <span className="text-accent font-mono">
                        {shortenAddress(comment.wallet, 6)}
                      </span>
                      <span>·</span>
                      <time>{formatCommentTime(comment.createdAt)}</time>
                    </div>
                    <p className="whitespace-pre-wrap text-base leading-relaxed text-white">
                      {comment.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
