import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SwapPanel } from "./SwapPanel";
import { ToastProvider } from "@/context/ToastContext";
import { WalletProvider } from "@/context/WalletContext";
import * as api from "@/lib/api";
import { ACCOUNTS, COIN, NETWORK, balancesFor } from "@/test/fixtures";
import type { Trade } from "@/types";

vi.mock("@/lib/api", () => ({
  getAccounts: vi.fn(),
  getConfig: vi.fn(),
  getBalances: vi.fn(),
  getBookmarks: vi.fn(),
  toggleBookmark: vi.fn(),
  getQuote: vi.fn(),
  swap: vi.fn(),
}));

const wallet = ACCOUNTS[0].address;

function renderPanel(onTrade = vi.fn()) {
  render(
    <WalletProvider>
      <ToastProvider>
        <SwapPanel
          coinAddress={COIN.address}
          coinName={COIN.name}
          coinSymbol={COIN.symbol}
          coinImage={COIN.imageUrl}
          onTrade={onTrade}
        />
      </ToastProvider>
    </WalletProvider>,
  );
  return { onTrade };
}

describe("SwapPanel", () => {
  beforeEach(() => {
    vi.mocked(api.getAccounts).mockResolvedValue(ACCOUNTS);
    vi.mocked(api.getConfig).mockResolvedValue(NETWORK);
    vi.mocked(api.getBookmarks).mockResolvedValue([]);
    vi.mocked(api.getBalances).mockResolvedValue(
      balancesFor(wallet, "10", { [COIN.address]: "5000" }),
    );
    vi.mocked(api.getQuote).mockImplementation(async (_address, side, amount) => ({
      side,
      amountIn: amount,
      amountOut: side === "buy" ? "123456.123456789" : "0.5",
      fee: "0.01",
    }));
  });

  it("is usable immediately with the default wallet", async () => {
    renderPanel();
    await waitFor(() => expect(screen.getByLabelText("ETH amount")).toBeEnabled());
    expect(screen.queryByText(/Connect/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /SWAP/ })).toBeDisabled();
  });

  it("quotes and executes a buy", async () => {
    const trade: Trade = {
      id: "t1",
      coinAddress: COIN.address,
      coinName: COIN.name,
      coinSymbol: COIN.symbol,
      coinImage: COIN.imageUrl,
      trader: wallet,
      type: "buy",
      amountEth: 1,
      amountCoins: 123456.12,
      price: 1e-8,
      txHash: "0xabc",
      blockNumber: 5,
      timestamp: "2026-01-01T00:00:00.000Z",
    };
    vi.mocked(api.swap).mockResolvedValue({
      trade,
      balances: balancesFor(wallet, "9", { [COIN.address]: "128456.12" }),
    });

    const { onTrade } = renderPanel();
    const input = await screen.findByLabelText("ETH amount");
    await waitFor(() => expect(input).toBeEnabled());

    fireEvent.change(input, { target: { value: "1" } });
    await waitFor(() =>
      expect(screen.getByLabelText("Estimated amount received")).toHaveValue("123456.123456"),
    );

    fireEvent.click(screen.getByRole("button", { name: /SWAP/ }));
    await waitFor(() =>
      expect(api.swap).toHaveBeenCalledWith({
        wallet,
        coinAddress: COIN.address,
        side: "buy",
        amount: "1",
      }),
    );
    expect(await screen.findByText(/Bought 123,456.12 TFROG successfully!/)).toBeInTheDocument();
    expect(onTrade).toHaveBeenCalled();
  });

  it("fills the full coin balance when switching to sell", async () => {
    renderPanel();
    const sellButton = await screen.findByRole("button", { name: "Sell" });
    await waitFor(() => expect(sellButton).toBeEnabled());
    await waitFor(() => expect(api.getBalances).toHaveBeenCalled());

    fireEvent.click(sellButton);
    expect(await screen.findByLabelText(`${COIN.symbol} amount`)).toHaveValue(5000);

    fireEvent.click(screen.getByRole("button", { name: "50%" }));
    expect(screen.getByLabelText(`${COIN.symbol} amount`)).toHaveValue(2500);
  });

  it("blocks buys larger than the ETH balance", async () => {
    renderPanel();
    const input = await screen.findByLabelText("ETH amount");
    await waitFor(() => expect(input).toBeEnabled());
    await waitFor(() => expect(api.getBalances).toHaveBeenCalled());

    fireEvent.change(input, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: /SWAP/ }));
    expect(await screen.findByText("Insufficient ETH balance.")).toBeInTheDocument();
    expect(api.swap).not.toHaveBeenCalled();
  });
});
