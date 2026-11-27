import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getAccounts, getBalances, getConfig } from "@/lib/api";
import type { NetworkConfig, WalletAccount, WalletBalances } from "@/types";

const STORAGE_KEY = "memepad:wallet";

interface WalletContextValue {
  address: string | null;
  isReady: boolean;
  isSwitching: boolean;
  accounts: WalletAccount[];
  network: NetworkConfig | null;
  balances: WalletBalances | null;
  ethBalance: string | null;
  isBalanceLoading: boolean;
  walletError: Error | null;
  switchWallet: (address: string) => Promise<void>;
  refreshBalances: () => Promise<void>;
  applyBalances: (balances: WalletBalances) => void;
  clearWalletError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function readStoredWallet(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredWallet(address: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, address);
  } catch {
    // Storage unavailable.
  }
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [network, setNetwork] = useState<NetworkConfig | null>(null);
  const [balances, setBalances] = useState<WalletBalances | null>(null);
  const [isBalanceLoading, setIsBalanceLoading] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [walletError, setWalletError] = useState<Error | null>(null);

  const loadBalances = useCallback(async (wallet: string) => {
    setIsBalanceLoading(true);
    try {
      setBalances(await getBalances(wallet));
    } finally {
      setIsBalanceLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getAccounts(), getConfig()])
      .then(([list, config]) => {
        if (cancelled) return;
        setAccounts(list);
        setNetwork(config);

        const stored = readStoredWallet()?.toLowerCase();
        const initial = list.find((account) => account.address === stored) ?? list[0];
        if (!initial) return;

        setAddress(initial.address);
        writeStoredWallet(initial.address);
        loadBalances(initial.address).catch((err: unknown) => {
          if (!cancelled) setWalletError(toError(err));
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) setWalletError(toError(err));
      });

    return () => {
      cancelled = true;
    };
  }, [loadBalances]);

  const switchWallet = useCallback(
    async (wallet: string) => {
      setIsSwitching(true);
      setWalletError(null);
      try {
        await loadBalances(wallet);
        setAddress(wallet);
        writeStoredWallet(wallet);
      } catch (err) {
        const error = toError(err);
        setWalletError(error);
        throw error;
      } finally {
        setIsSwitching(false);
      }
    },
    [loadBalances],
  );

  const refreshBalances = useCallback(async () => {
    if (address) await loadBalances(address);
  }, [address, loadBalances]);

  const applyBalances = useCallback((next: WalletBalances) => setBalances(next), []);
  const clearWalletError = useCallback(() => setWalletError(null), []);

  const value = useMemo<WalletContextValue>(
    () => ({
      address,
      isReady: Boolean(address),
      isSwitching,
      accounts,
      network,
      balances,
      ethBalance: balances?.eth ?? null,
      isBalanceLoading,
      walletError,
      switchWallet,
      refreshBalances,
      applyBalances,
      clearWalletError,
    }),
    [
      address,
      isSwitching,
      accounts,
      network,
      balances,
      isBalanceLoading,
      walletError,
      switchWallet,
      refreshBalances,
      applyBalances,
      clearWalletError,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWallet must be used within WalletProvider");
  }
  return context;
}
