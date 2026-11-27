import type {
  Coin,
  CoinComment,
  CoinHolder,
  CoinSort,
  CreateCoinPayload,
  NetworkConfig,
  SwapQuote,
  Trade,
  TradeSide,
  WalletAccount,
  WalletBalances,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const VIEWER_STORAGE_KEY = "memepad:viewer";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isJsonBody = typeof init.body === "string";
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: isJsonBody ? { "Content-Type": "application/json", ...init.headers } : init.headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Response had no JSON body.
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const post = <T>(path: string, body: unknown) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) });

export async function getConfig(): Promise<NetworkConfig> {
  return (await request<{ config: NetworkConfig }>("/config")).config;
}

export async function getAccounts(): Promise<WalletAccount[]> {
  return (await request<{ accounts: WalletAccount[] }>("/wallets")).accounts;
}

export async function getBalances(wallet: string): Promise<WalletBalances> {
  return (await request<{ balances: WalletBalances }>(`/wallets/${wallet}`)).balances;
}

export async function getCoins(sort: CoinSort = "all"): Promise<Coin[]> {
  return (await request<{ coins: Coin[] }>(`/coins?sort=${sort}`)).coins;
}

export async function getCoin(address: string): Promise<Coin | null> {
  try {
    return (await request<{ coin: Coin }>(`/coins/${address}`)).coin;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export async function searchCoins(query: string): Promise<Coin[]> {
  return (await request<{ coins: Coin[] }>(`/coins/search?q=${encodeURIComponent(query)}`)).coins;
}

export async function getCoinHolders(address: string): Promise<CoinHolder[]> {
  return (await request<{ holders: CoinHolder[] }>(`/coins/${address}/holders`)).holders;
}

export async function getCoinComments(address: string): Promise<CoinComment[]> {
  return (await request<{ comments: CoinComment[] }>(`/coins/${address}/comments`)).comments;
}

export async function postCoinComment(
  address: string,
  wallet: string,
  body: string,
): Promise<CoinComment> {
  return (await post<{ comment: CoinComment }>(`/coins/${address}/comments`, { wallet, body })).comment;
}

export async function getQuote(address: string, side: TradeSide, amount: string): Promise<SwapQuote> {
  const params = new URLSearchParams({ side, amount });
  return (await request<{ quote: SwapQuote }>(`/coins/${address}/quote?${params}`)).quote;
}

export async function swap(input: {
  wallet: string;
  coinAddress: string;
  side: TradeSide;
  amount: string;
}): Promise<{ trade: Trade; balances: WalletBalances }> {
  return post("/trades", input);
}

export async function getTrades(wallet?: string): Promise<Trade[]> {
  const path = wallet ? `/trades?wallet=${encodeURIComponent(wallet)}` : "/trades";
  return (await request<{ trades: Trade[] }>(path)).trades;
}

export async function getBookmarks(wallet: string): Promise<Coin[]> {
  return (await request<{ coins: Coin[] }>(`/bookmarks?wallet=${encodeURIComponent(wallet)}`)).coins;
}

export async function toggleBookmark(wallet: string, coinAddress: string): Promise<boolean> {
  return (await post<{ bookmarked: boolean }>("/bookmarks", { wallet, coinAddress })).bookmarked;
}

function getViewerKey(): string {
  try {
    let key = sessionStorage.getItem(VIEWER_STORAGE_KEY);
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem(VIEWER_STORAGE_KEY, key);
    }
    return key;
  } catch {
    return "anonymous";
  }
}

export async function recordCoinView(address: string): Promise<void> {
  try {
    await post(`/coins/${address}/view`, { viewerKey: getViewerKey() });
  } catch {
    // View tracking is best-effort.
  }
}

export async function createCoin(
  payload: CreateCoinPayload,
): Promise<{ coin: Coin; balances: WalletBalances }> {
  const form = new FormData();
  form.append("name", payload.name);
  form.append("symbol", payload.symbol);
  form.append("description", payload.description);
  form.append("creator", payload.creator);
  form.append("image", payload.image);
  if (payload.devBuy) form.append("devBuy", payload.devBuy);
  if (payload.telegram) form.append("telegram", payload.telegram);
  if (payload.twitter) form.append("twitter", payload.twitter);
  if (payload.website) form.append("website", payload.website);
  return request("/coins", { method: "POST", body: form });
}
