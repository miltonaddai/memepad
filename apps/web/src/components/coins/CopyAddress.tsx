import { useCallback, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";

interface CopyAddressProps {
  address: string;
  className?: string;
  copiedMessage?: string;
  ariaLabel?: string;
}

export function CopyAddress({
  address,
  className,
  copiedMessage = "Address copied",
  ariaLabel = "Copy address",
}: CopyAddressProps) {
  const { showSuccess, showError } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      try {
        await navigator.clipboard.writeText(address);
        setCopied(true);
        showSuccess(copiedMessage);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        showError("Failed to copy address");
      }
    },
    [address, copiedMessage, showError, showSuccess],
  );

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="break-all font-mono text-sm text-muted-foreground md:text-base">{address}</span>
      <button
        type="button"
        onClick={(event) => void handleCopy(event)}
        aria-label={ariaLabel}
        className="shrink-0 cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-accent"
      >
        {copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}
