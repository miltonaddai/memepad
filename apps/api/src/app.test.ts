import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { Express } from "express";
import type { Coin } from "@memepad/shared";
import { createApp } from "./app.js";
import { createSeededMarket } from "./seed/seed.js";
import type { Market } from "./services/market.js";

const NOW = Date.parse("2026-03-01T12:00:00Z");
const PNG = Buffer.from("89504e470d0a1a0a", "hex");

describe("API", () => {
  let market: Market;
  let app: Express;
  let wallet: string;
  let coin: Coin;

  beforeEach(() => {
    market = createSeededMarket({ seed: 11, clock: () => NOW, coinCount: 4 });
    app = createApp(market);
    wallet = market.accounts()[1].address;
    coin = market.listCoins("all")[0];
  });

  it("reports health and network config", async () => {
    const health = await request(app).get("/health").expect(200);
    expect(health.body.status).toBe("ok");

    const { body } = await request(app).get("/api/config").expect(200);
    expect(body.config).toMatchObject({ appName: "Memepad", chainName: "Memepad Devnet", coinSupply: 1e9 });
  });

  it("lists coins with sorting and search", async () => {
    for (const sort of ["all", "hot", "trending"]) {
      const { body } = await request(app).get(`/api/coins?sort=${sort}`).expect(200);
      expect(body.coins).toHaveLength(4);
    }
    const { body } = await request(app).get(`/api/coins/search?q=${coin.symbol}`).expect(200);
    expect(body.coins[0].address).toBe(coin.address);
  });

  it("returns coin details, holders and comments", async () => {
    await request(app).get(`/api/coins/${coin.address}`).expect(200);
    const holders = await request(app).get(`/api/coins/${coin.address}/holders`).expect(200);
    expect(Array.isArray(holders.body.holders)).toBe(true);
    const comments = await request(app).get(`/api/coins/${coin.address}/comments`).expect(200);
    expect(comments.body.comments.length).toBeGreaterThan(0);
  });

  it("returns 404 for unknown coins and routes", async () => {
    const missing = "0x0000000000000000000000000000000000000001";
    await request(app).get(`/api/coins/${missing}`).expect(404);
    await request(app).get(`/api/coins/${missing}/holders`).expect(404);
    await request(app).get(`/api/coins/${coin.address}/chart`).expect(404);
    await request(app).get("/api/nope").expect(404);
  });

  it("lists demo wallets and balances", async () => {
    const { body } = await request(app).get("/api/wallets").expect(200);
    expect(body.accounts).toHaveLength(6);
    const balances = await request(app).get(`/api/wallets/${wallet}`).expect(200);
    expect(balances.body.balances.address).toBe(wallet);
    await request(app).get("/api/wallets/bad").expect(400);
  });

  it("quotes and executes a buy then a sell", async () => {
    const quote = await request(app)
      .get(`/api/coins/${coin.address}/quote?side=buy&amount=0.5`)
      .expect(200);
    expect(Number(quote.body.quote.amountOut)).toBeGreaterThan(0);

    const before = Number(market.balances(wallet).eth);
    const buy = await request(app)
      .post("/api/trades")
      .send({ wallet, coinAddress: coin.address, side: "buy", amount: "0.5" })
      .expect(201);
    expect(Number(buy.body.balances.eth)).toBeCloseTo(before - 0.5, 9);
    const held = buy.body.balances.coins[coin.address];

    const sell = await request(app)
      .post("/api/trades")
      .send({ wallet, coinAddress: coin.address, side: "sell", amount: held })
      .expect(201);
    expect(sell.body.trade.type).toBe("sell");

    const history = await request(app).get(`/api/trades?wallet=${wallet}`).expect(200);
    expect(history.body.trades[0].txHash).toBe(sell.body.trade.txHash);
  });

  it("rejects invalid trades", async () => {
    await request(app)
      .post("/api/trades")
      .send({ wallet, coinAddress: coin.address, side: "buy", amount: "1000000" })
      .expect(400);
    await request(app)
      .post("/api/trades")
      .send({ wallet, coinAddress: coin.address, side: "hold", amount: "1" })
      .expect(400);
  });

  it("creates a coin from a multipart upload and serves its image", async () => {
    const res = await request(app)
      .post("/api/coins")
      .field("name", "Upload Coin")
      .field("symbol", "upl")
      .field("description", "Created in a test")
      .field("creator", wallet)
      .field("devBuy", "0.1")
      .attach("image", PNG, { filename: "coin.png", contentType: "image/png" })
      .expect(201);

    expect(res.body.coin.symbol).toBe("UPL");
    expect(res.body.coin.holders).toBe(1);

    const image = await request(app).get(res.body.coin.imageUrl).expect(200);
    expect(image.headers["content-type"]).toBe("image/png");
  });

  it("validates coin creation input", async () => {
    await request(app)
      .post("/api/coins")
      .field("name", "No Image")
      .field("symbol", "NOIMG")
      .field("description", "x")
      .field("creator", wallet)
      .expect(400);

    await request(app)
      .post("/api/coins")
      .field("name", "")
      .field("symbol", "X")
      .field("description", "x")
      .field("creator", wallet)
      .attach("image", PNG, { filename: "coin.png", contentType: "image/png" })
      .expect(400);
  });

  it("toggles bookmarks, posts comments and records views", async () => {
    const toggled = await request(app)
      .post("/api/bookmarks")
      .send({ wallet, coinAddress: coin.address })
      .expect(200);
    expect(toggled.body.bookmarked).toBe(true);
    const list = await request(app).get(`/api/bookmarks?wallet=${wallet}`).expect(200);
    expect(list.body.coins.map((c: Coin) => c.address)).toContain(coin.address);

    const comment = await request(app)
      .post(`/api/coins/${coin.address}/comments`)
      .send({ wallet, body: "gm" })
      .expect(201);
    expect(comment.body.comment.body).toBe("gm");

    await request(app).post(`/api/coins/${coin.address}/view`).send({ viewerKey: "abc" }).expect(204);
    await request(app).post(`/api/coins/${coin.address}/view`).send({}).expect(400);
  });
});
