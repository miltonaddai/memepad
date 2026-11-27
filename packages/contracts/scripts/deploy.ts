import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const protocolFeeBps = 100;
  const creationFee = ethers.parseEther("0.0001");

  const BondingCurve = await ethers.getContractFactory("BondingCurve");
  const curve = await BondingCurve.deploy(deployer.address, protocolFeeBps);
  await curve.waitForDeployment();

  const CoinFactory = await ethers.getContractFactory("CoinFactory");
  const factory = await CoinFactory.deploy(await curve.getAddress(), deployer.address, creationFee);
  await factory.waitForDeployment();

  await curve.setFactory(await factory.getAddress());

  console.log("BondingCurve:", await curve.getAddress());
  console.log("CoinFactory:", await factory.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
