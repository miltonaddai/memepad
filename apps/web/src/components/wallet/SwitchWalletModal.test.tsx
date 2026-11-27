import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SwitchWalletModal } from "./SwitchWalletModal";
import { WalletProvider, useWallet } from "@/context/WalletContext";
import * as api from "@/lib/api";
import { ACCOUNTS, NETWORK, balancesFor } from "@/test/fixtures";

vi.mock("@/lib/api", () => ({
  getAccounts: vi.fn(),
  getConfig: vi.fn(),
  getBalances: vi.fn(),
}));

function WalletStatus() {
  const { address, ethBalance } = useWallet();
  return (
    <div>
      <span data-testid="address">{address ?? "none"}</span>
      <span data-testid="eth">{ethBalance ?? "-"}</span>
    </div>
  );
}

function renderWallet(modalOpen = false, onOpenChange = vi.fn()) {
  render(
    <WalletProvider>
      <SwitchWalletModal open={modalOpen} onOpenChange={onOpenChange} />
      <WalletStatus />
    </WalletProvider>,
  );
  return { onOpenChange };
}

describe("wallet", () => {
  beforeEach(() => {
    vi.mocked(api.getAccounts).mockResolvedValue(ACCOUNTS);
    vi.mocked(api.getConfig).mockResolvedValue(NETWORK);
    vi.mocked(api.getBalances).mockImplementation(async (address) => balancesFor(address, "12.5"));
  });

  it("activates the first demo wallet without any connect step", async () => {
    renderWallet();
    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[0].address));
    await waitFor(() => expect(screen.getByTestId("eth")).toHaveTextContent("12.5"));
    expect(localStorage.getItem("memepad:wallet")).toBe(ACCOUNTS[0].address);
  });

  it("restores the previously used wallet", async () => {
    localStorage.setItem("memepad:wallet", ACCOUNTS[1].address);
    renderWallet();
    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[1].address));
  });

  it("falls back to the first wallet when the stored one is unknown", async () => {
    localStorage.setItem("memepad:wallet", "0x9999999999999999999999999999999999999999");
    renderWallet();
    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[0].address));
  });

  it("switches to the selected wallet", async () => {
    const { onOpenChange } = renderWallet(true);
    expect(await screen.findByText(/Memepad Devnet/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[0].address));

    fireEvent.click(screen.getByRole("button", { name: /Demo Wallet 2/ }));

    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[1].address));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(localStorage.getItem("memepad:wallet")).toBe(ACCOUNTS[1].address);
  });

  it("keeps the current wallet and shows an error when switching fails", async () => {
    renderWallet(true);
    await waitFor(() => expect(screen.getByTestId("eth")).toHaveTextContent("12.5"));

    vi.mocked(api.getBalances).mockRejectedValue(new Error("Wallet unavailable"));
    fireEvent.click(await screen.findByRole("button", { name: /Demo Wallet 2/ }));

    expect(await screen.findByText("Wallet unavailable")).toBeInTheDocument();
    expect(screen.getByTestId("address")).toHaveTextContent(ACCOUNTS[0].address);
  });
});
