import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, Plus, X, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwitchWalletModal } from "@/components/wallet/SwitchWalletModal";
import { useWallet } from "@/context/WalletContext";
import { cn, formatAmount, shortenAddress } from "@/lib/utils";

const navLinks = [
  { to: "/", label: "All" },
  { to: "/hot", label: "Hot" },
  { to: "/trending", label: "Trending" },
  { to: "/search", label: "Search" },
];

const walletMenuLinks = [
  { to: "/history", label: "History" },
  { to: "/bookmarks", label: "Bookmarks" },
];

const menuPanelClass =
  "absolute right-0 top-full z-50 mt-2 min-w-[200px] rounded-xl border border-border bg-card p-2 shadow-[0_8px_32px_rgba(0,0,0,0.45)]";

export function Navbar() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const { address, accounts, ethBalance: rawEthBalance, isBalanceLoading, network } = useWallet();
  const ethBalance = formatAmount(rawEthBalance);
  const accountLabel = accounts.find((account) => account.address === address)?.label;
  const balanceLabel = isBalanceLoading || ethBalance == null ? "…" : `${ethBalance} ETH`;

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const openSwitchModal = () => {
    setMenuOpen(false);
    setSwitchModalOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-50 px-4 py-4 md:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md md:px-6">
          <Link to="/" className="text-2xl text-white md:text-3xl">
            Memepad
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "text-xl transition-colors hover:text-accent",
                  isActive(link.to) ? "text-accent" : "text-white",
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="h-6 w-px bg-border" />
            <Link
              to="/create"
              className="flex items-center gap-2 text-xl text-accent transition-opacity hover:opacity-80"
            >
              Create
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-accent">
                <Plus className="h-4 w-4" />
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={openSwitchModal}
              className="hidden gap-2 sm:inline-flex"
              aria-label="Switch wallet"
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span className="flex items-center gap-2">
                {address ? shortenAddress(address) : "Loading wallet…"}
                <span className="text-muted-foreground">·</span>
                <span className="text-accent">{balanceLabel}</span>
              </span>
            </Button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="cursor-pointer text-accent"
                aria-label="Menu"
              >
                {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className={menuPanelClass}
                  >
                    <div className="rounded-lg px-4 pt-3 text-sm text-muted-foreground">
                      {network?.chainName ?? "Memepad"}
                    </div>
                    <div className="rounded-lg px-4 pb-2 pt-1 text-white">
                      <p className="text-lg">{accountLabel ?? (address ? shortenAddress(address) : "…")}</p>
                      <p className="text-xl text-accent">{balanceLabel}</p>
                    </div>

                    <div className="md:hidden">
                      {navLinks.map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          onClick={() => setMenuOpen(false)}
                          className={cn(
                            "block rounded-lg px-4 py-3 text-xl transition-colors hover:bg-muted",
                            isActive(link.to) ? "text-accent" : "text-white",
                          )}
                        >
                          {link.label}
                        </Link>
                      ))}
                      <Link
                        to="/create"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-4 py-3 text-xl text-accent hover:bg-muted"
                      >
                        Create
                        <Plus className="h-4 w-4" />
                      </Link>
                    </div>

                    {walletMenuLinks.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "block rounded-lg px-4 py-3 text-xl transition-colors hover:bg-muted",
                          isActive(link.to) ? "text-accent" : "text-white",
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}

                    <Button variant="outline" size="sm" className="mt-1 w-full" onClick={openSwitchModal}>
                      Switch wallet
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </nav>
      </header>

      <SwitchWalletModal open={switchModalOpen} onOpenChange={setSwitchModalOpen} />
    </>
  );
}
