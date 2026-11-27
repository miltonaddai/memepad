# @memepad/contracts

Solidity reference implementation of the Memepad protocol. The API's ledger in `apps/api` mirrors the curve math in `packages/shared/src/bondingCurve.ts`.

| Contract       | Role                                                              |
| -------------- | ----------------------------------------------------------------- |
| `CoinFactory`  | Creates coins and pools; emits `CoinCreated`                      |
| `BondingCurve` | Buy/sell router; emits `CoinBought` / `CoinSold`; collects fees   |
| `MemepadCoin`  | ERC-20 with a 1B supply minted to the curve                       |

Fees: 1% protocol fee on buys and sells, 0.0001 ETH creation fee.

## Commands

```bash
npm run compile -w @memepad/contracts
npm run test -w @memepad/contracts
npm run node -w @memepad/contracts          # local Hardhat node
npm run deploy:local -w @memepad/contracts  # deploy to the local node
```

Compiling requires the solc 0.8.24 compiler to be available in the Hardhat compiler cache.
