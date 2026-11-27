import { useEffect } from "react";
import { Check, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/context/WalletContext";
import { cn, shortenAddress } from "@/lib/utils";

interface SwitchWalletModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SwitchWalletModal({ open, onOpenChange }: SwitchWalletModalProps) {
  const { address, accounts, network, switchWallet, isSwitching, walletError, clearWalletError } =
    useWallet();

  useEffect(() => {
    if (!open) clearWalletError();
  }, [open, clearWalletError]);

  const handleSelect = async (wallet: string) => {
    if (wallet === address) {
      onOpenChange(false);
      return;
    }
    try {
      await switchWallet(wallet);
      onOpenChange(false);
    } catch {
      // Surfaced through walletError.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Switch Wallet</DialogTitle>
          <DialogDescription>
            Choose a wallet to use on {network?.chainName ?? "Memepad"}.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-2">
          {accounts.map((account) => {
            const active = account.address === address;
            return (
              <Button
                key={account.address}
                variant="outline"
                className={cn("h-14 w-full justify-between text-xl", active && "bg-accent/10")}
                disabled={isSwitching}
                aria-current={active ? "true" : undefined}
                onClick={() => void handleSelect(account.address)}
              >
                <span className="flex items-center gap-2">
                  {active ? <Check className="h-5 w-5" /> : <Wallet className="h-5 w-5" />}
                  {account.label}
                </span>
                <span className="font-mono text-sm text-muted-foreground">
                  {shortenAddress(account.address)}
                </span>
              </Button>
            );
          })}
        </div>

        {walletError && (
          <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {walletError.message}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
