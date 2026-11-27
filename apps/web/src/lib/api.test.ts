import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, createCoin, getCoin, getCoins, recordCoinView, swap } from "./api";
import { COIN } from "@/test/fixtures";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("api client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests sorted coin lists", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ coins: [COIN] }));
    await expect(getCoins("hot")).resolves.toEqual([COIN]);
    expect(fetchMock).toHaveBeenCalledWith("/api/coins?sort=hot", expect.anything());
  });

  it("returns null for missing coins and throws for other errors", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "Coin not found" }, 404));
    await expect(getCoin(COIN.address)).resolves.toBeNull();

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500));
    await expect(getCoin(COIN.address)).rejects.toEqual(new ApiError(500, "boom"));
  });

  it("surfaces server error messages", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "Insufficient ETH balance" }, 400));
    await expect(
      swap({ wallet: "0x1", coinAddress: COIN.address, side: "buy", amount: "1" }),
    ).rejects.toThrow("Insufficient ETH balance");
  });

  it("posts JSON for swaps", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ trade: {}, balances: {} }, 201));
    await swap({ wallet: "0x1", coinAddress: COIN.address, side: "sell", amount: "5" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/trades");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      wallet: "0x1",
      coinAddress: COIN.address,
      side: "sell",
      amount: "5",
    });
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("sends multipart form data when creating a coin", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ coin: COIN, balances: {} }, 201));
    const image = new File(["img"], "coin.png", { type: "image/png" });
    await createCoin({
      name: "Frog",
      symbol: "FRG",
      description: "desc",
      creator: "0x1",
      image,
      devBuy: "0.1",
    });
    const [, init] = fetchMock.mock.calls[0];
    const body = init?.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("name")).toBe("Frog");
    expect(body.get("devBuy")).toBe("0.1");
    expect(body.get("telegram")).toBeNull();
    expect(init?.headers).toBeUndefined();
  });

  it("never throws when recording views", async () => {
    fetchMock.mockRejectedValue(new Error("Network down"));
    await expect(recordCoinView(COIN.address)).resolves.toBeUndefined();
  });
});
