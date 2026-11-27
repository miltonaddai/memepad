import { beforeEach, describe, expect, it } from "vitest";
import { createRng, parseEther } from "@memepad/shared";
import { Ledger } from "../chain/ledger.js";
import { Store } from "../store/store.js";
import { Market } from "./market.js";

const START = Date.parse("2026-01-01T00:00:00Z");

describe("Market", () => {
  let now: number;
  let market: Market;
  let alice: string;
  let bob: string;

  beforeEach(() => {
    now = START;
    const ledger = new Ledger(createRng(5));
    market = new Market(ledger, new Store(), () => now);
    alice = ledger.newAddress();
    bob = ledger.newAddress();
    ledger.fund(alice, parseEther("20"));
    ledger.fund(bob, parseEther("20"));
  });

  function create(name = "Test Coin", devBuy = 0n) {
    return market.createCoin({
      name,
      symbol: name.slice(0, 4).toUpperCase(),
      description: `${name} description`,
      imageUrl: "/assets/placeholder-1.jpg",
      creator: alice,
      devBuyWei: devBuy,
    });
  }

  it("creates a coin with metadata and an optional dev buy", () => {
    const coin = create("Alpha", parseEther("1"));
    expect(coin.name).toBe("Alpha");
    expect(coin.creator).toBe(alice);
    expect(coin.holders).toBe(1);
    expect(coin.bondingCurvePercent).toBeGreaterThan(0);
    expect(market.trades(alice)).toHaveLength(1);
    expect(market.store.coins.get(coin.address)?.metadataCid).toMatch(/^bafy[0-9a-f]{52}$/);
  });

  it("requires an image and enough ETH", () => {
    expect(() =>
      market.createCoin({ name: "X", symbol: "X", description: "x", creator: alice }),
    ).toThrow("Image is required");
    expect(() => create("Whale", parseEther("100"))).toThrow("Insufficient ETH");
  });

  it("stores uploaded images and serves them back", () => {
    const coin = market.createCoin({
      name: "Pic",
      symbol: "PIC",
      description: "pic",
      creator: alice,
      image: { data: Buffer.from("img"), mimeType: "image/png" },
    });
    const id = coin.imageUrl.replace("/api/media/", "");
    expect(market.getMedia(id)?.data.toString()).toBe("img");
    expect(() => market.storeMedia({ data: Buffer.from("x"), mimeType: "text/plain" })).toThrow();
  });

  it("quotes and swaps", () => {
    const coin = create();
    const quote = market.quote(coin.address, "buy", "1");
    expect(quote.fee).toBe("0.01");

    const { trade, balances } = market.swap(bob, coin.address, "buy", "1");
    expect(trade.amountCoins).toBeCloseTo(Number(quote.amountOut), 6);
    expect(balances.eth).toBe("19");
    expect(balances.coins[coin.address]).toBe(quote.amountOut);

    const sellQuote = market.quote(coin.address, "sell", balances.coins[coin.address]);
    const sold = market.swap(bob, coin.address, "sell", balances.coins[coin.address]);
    expect(sold.trade.amountEth).toBeCloseTo(Number(sellQuote.amountOut), 9);
    expect(sold.balances.coins[coin.address]).toBeUndefined();
  });

  it("rejects invalid amounts and unknown coins", () => {
    const coin = create();
    expect(() => market.quote(coin.address, "buy", "abc")).toThrow("Invalid amount");
    expect(() => market.swap(bob, "0x0000000000000000000000000000000000000001", "buy", "1")).toThrow(
      "Coin not found",
    );
    expect(market.getCoin("not-an-address")).toBeNull();
  });

  it("computes price changes and volume over time windows", () => {
    const coin = create();
    now = START + 60 * 60_000;
    market.swap(bob, coin.address, "buy", "2");
    const view = market.getCoin(coin.address)!;
    expect(view.volume24h).toBe(2);
    expect(view.tradeCount24h).toBe(1);
    expect(view.priceChange5m).toBeGreaterThan(0);
    expect(view.marketCap).toBeCloseTo(view.price * 1_000_000_000, 6);
  });

  it("ranks hot coins by attention and trending coins by momentum", () => {
    const quiet = create("Quiet");
    const busy = create("Busy");
    for (let i = 0; i < 5; i++) market.recordView(busy.address, `viewer-${i}`);
    market.swap(bob, busy.address, "buy", "1");

    expect(market.listCoins("hot")[0].address).toBe(busy.address);
    expect(market.listCoins("trending")[0].address).toBe(busy.address);
    expect(market.listCoins("all").map((c) => c.address)).toContain(quiet.address);
  });

  it("deduplicates views from the same viewer within an hour", () => {
    const coin = create();
    expect(market.recordView(coin.address, "v")).toBe(true);
    expect(market.recordView(coin.address, "v")).toBe(false);
    now += 61 * 60_000;
    expect(market.recordView(coin.address, "v")).toBe(true);
  });

  it("searches by name, symbol and address", () => {
    const alpha = create("Alpha");
    create("Beta");
    expect(market.searchCoins("alp").map((c) => c.address)).toEqual([alpha.address]);
    expect(market.searchCoins("BETA")).toHaveLength(1);
    expect(market.searchCoins(alpha.address.slice(2, 12))).toHaveLength(1);
    expect(market.searchCoins("")).toHaveLength(2);
  });

  it("toggles bookmarks", () => {
    const coin = create();
    expect(market.toggleBookmark(bob, coin.address)).toBe(true);
    expect(market.bookmarks(bob).map((c) => c.address)).toEqual([coin.address]);
    expect(market.toggleBookmark(bob, coin.address)).toBe(false);
    expect(market.bookmarks(bob)).toEqual([]);
  });

  it("adds trimmed comments newest first", () => {
    const coin = create();
    market.addComment(coin.address, bob, "  first  ");
    now += 1000;
    market.addComment(coin.address, alice, "second");
    const comments = market.comments(coin.address);
    expect(comments.map((c) => c.body)).toEqual(["second", "first"]);
    expect(() => market.addComment(coin.address, bob, "   ")).toThrow("empty");
  });

  it("lists holders with supply percentages", () => {
    const coin = create();
    market.swap(bob, coin.address, "buy", "1");
    const [holder] = market.holders(coin.address);
    expect(holder.rank).toBe(1);
    expect(holder.wallet).toBe(bob);
    expect(holder.percentage).toBeCloseTo((holder.balance / 1_000_000_000) * 100, 10);
  });
});
