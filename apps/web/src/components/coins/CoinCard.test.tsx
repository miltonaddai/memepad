import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CoinCard, CoinGrid } from "./CoinCard";
import { COIN } from "@/test/fixtures";

describe("CoinCard", () => {
  it("links to the coin page and shows its details", () => {
    render(
      <MemoryRouter>
        <CoinCard coin={COIN} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: COIN.name })).toBeInTheDocument();
    expect(screen.getByText(COIN.description)).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", `/coin/${COIN.address}`);
    expect(screen.getByText(/Market Cap -/)).toBeInTheDocument();
  });

  it("renders one card per coin in a grid", () => {
    const second = { ...COIN, id: "2", address: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", name: "Other" };
    render(
      <MemoryRouter>
        <CoinGrid coins={[COIN, second]} variant="grid" />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByAltText("Other")).toBeInTheDocument();
  });
});
