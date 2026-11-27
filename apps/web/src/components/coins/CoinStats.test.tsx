import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoinStats } from "./CoinStats";
import { ToastProvider } from "@/context/ToastContext";
import { COIN } from "@/test/fixtures";

function renderStats(coin = COIN) {
  render(
    <ToastProvider>
      <CoinStats coin={coin} />
    </ToastProvider>,
  );
}

describe("CoinStats", () => {
  it("shows supply, contract address, price and market stats", () => {
    renderStats();
    expect(screen.getByText(`1,000,000,000 ${COIN.symbol}`)).toBeInTheDocument();
    expect(screen.getByText(COIN.address)).toBeInTheDocument();
    expect(screen.getByText(/0\.0000000200 ETH/)).toBeInTheDocument();
    expect(screen.getByText("+5.00% (24h)")).toBeInTheDocument();
    expect(screen.getByText("1.5 ETH")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("marks negative price moves", () => {
    renderStats({ ...COIN, priceChange24h: -3.5 });
    expect(screen.getByText("-3.50% (24h)")).toBeInTheDocument();
  });
});
