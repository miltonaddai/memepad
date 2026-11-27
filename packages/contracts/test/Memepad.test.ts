import { ethers } from "hardhat";
import { expect } from "chai";
import type { Contract } from "ethers";

const PROTOCOL_FEE_BPS = 100n;
const CREATION_FEE = ethers.parseEther("0.0001");

async function deployFixture() {
  const [owner, trader, treasury] = await ethers.getSigners();

  const curve = await ethers.deployContract("BondingCurve", [treasury.address, PROTOCOL_FEE_BPS]);
  const factory = await ethers.deployContract("CoinFactory", [
    await curve.getAddress(),
    treasury.address,
    CREATION_FEE,
  ]);
  await curve.setFactory(await factory.getAddress());

  return { owner, trader, treasury, curve, factory };
}

async function createCoin(factory: Contract, signer: Awaited<ReturnType<typeof deployFixture>>["trader"]) {
  const tx = await factory.connect(signer).getFunction("createCoin")("Meme", "MEME", "bafymeme", {
    value: CREATION_FEE,
  });
  const receipt = await tx.wait();
  for (const log of receipt!.logs) {
    const parsed = factory.interface.parseLog(log);
    if (parsed?.name === "CoinCreated") return parsed.args.coin as string;
  }
  throw new Error("CoinCreated event not found");
}

describe("Memepad protocol", () => {
  it("creates a coin and pool with the full supply on the curve", async () => {
    const { factory, trader, curve } = await deployFixture();

    await expect(
      factory.connect(trader).getFunction("createCoin")("Funny", "FUNNY", "bafytest", { value: CREATION_FEE }),
    ).to.emit(factory, "CoinCreated");

    const coinAddress = await createCoin(factory, trader);
    const coin = await ethers.getContractAt("MemepadCoin", coinAddress);

    expect(await coin.name()).to.equal("Meme");
    expect(await coin.symbol()).to.equal("MEME");
    expect(await coin.balanceOf(await curve.getAddress())).to.equal(ethers.parseEther("1000000000"));
  });

  it("rejects creation without the fee or with invalid metadata", async () => {
    const { factory, trader } = await deployFixture();
    const create = factory.connect(trader).getFunction("createCoin");

    await expect(create("Meme", "MEME", "bafy", { value: 0 })).to.be.revertedWith(
      "Insufficient creation fee",
    );
    await expect(create("", "MEME", "bafy", { value: CREATION_FEE })).to.be.revertedWith("Invalid name");
    await expect(create("Meme", "TOOLONGSYMBOL", "bafy", { value: CREATION_FEE })).to.be.revertedWith(
      "Invalid symbol",
    );
  });

  it("supports buy and sell with the protocol fee", async () => {
    const { factory, trader, treasury, curve } = await deployFixture();
    const coinAddress = await createCoin(factory, trader);
    const coin = await ethers.getContractAt("MemepadCoin", coinAddress);

    const treasuryBefore = await ethers.provider.getBalance(treasury.address);
    const buyValue = ethers.parseEther("1");
    const [quotedOut] = await curve.getBuyQuote(coinAddress, buyValue);

    await expect(curve.connect(trader).getFunction("buy")(coinAddress, { value: buyValue })).to.emit(
      curve,
      "CoinBought",
    );

    const treasuryAfterBuy = await ethers.provider.getBalance(treasury.address);
    expect(treasuryAfterBuy - treasuryBefore).to.equal((buyValue * PROTOCOL_FEE_BPS) / 10_000n);

    const balance = await coin.balanceOf(trader.address);
    expect(balance).to.equal(quotedOut);

    await coin.connect(trader).getFunction("approve")(await curve.getAddress(), balance);
    await expect(curve.connect(trader).getFunction("sell")(coinAddress, balance)).to.emit(curve, "CoinSold");
    expect(await coin.balanceOf(trader.address)).to.equal(0n);
  });
});
