# Memepad

A meme coin launchpad with bonding-curve pricing and a full web UI.

## Workspace layout

| Package                                    | Stack                          | Purpose                                              |
| ------------------------------------------ | ------------------------------ | ---------------------------------------------------- |
| [`apps/web`](apps/web)                     | Vite, React, Tailwind          | Web UI                                               |
| [`apps/api`](apps/api)                     | Express, zod                   | REST API, in-memory ledger, seeded market data       |
| [`packages/shared`](packages/shared)       | TypeScript                     | Types, bonding-curve math, ranking                  |
| [`packages/contracts`](packages/contracts) | Hardhat, Solidity              | Reference contracts (`CoinFactory`, `BondingCurve`)  |

The workspace uses npm workspaces. Node 20 or newer is required.

## Quick start

```bash
npm install
npm run dev        # API on http://localhost:3001, web on http://localhost:5173
```

Open the web app and start trading. The first demo wallet is active by default. Use the wallet button in the navbar to switch between the six demo wallets, each of which starts with 25 ETH.

## Data

All data is generated at API startup from a deterministic seed:

- 15 coins with images from `apps/web/public/assets`
- 6 demo wallets and 24 background trader wallets with randomly generated addresses
- roughly 1,300 historical trades, plus comments, page views and bookmarks
- a background market that places new trades every few seconds, so prices and rankings keep moving

Nothing is persisted. Restarting the API resets the market to the same seeded state. Change `SEED` to get a different market.

## Configuration

`apps/api/.env`

| Variable                | Default | Description                                               |
| ----------------------- | ------- | --------------------------------------------------------- |
| `PORT`                  | `3001`  | API port                                                  |
| `SEED`                  | `1337`  | Seed for generated wallets, coins and trades              |
| `SIMULATOR_INTERVAL_MS` | `4000`  | Interval between background trades; `0` disables them     |

`apps/web/.env`

| Variable             | Default | Description                                           |
| -------------------- | ------- | ----------------------------------------------------- |
| `VITE_API_URL`       | `/api`  | API base URL (proxied to port 3001 by Vite)           |
| `VITE_ETH_USD_PRICE` | `3000`  | Fixed ETH/USD rate for market cap display; empty = ETH |

## Scripts

```bash
npm run dev             # API + web
npm run dev:api         # API only
npm run dev:web         # web only
npm test                # shared, api and web test suites
npm run typecheck       # typecheck shared, api and web
npm run build           # production build of the web app
npm run test:contracts  # Hardhat tests (requires the solc 0.8.24 compiler in the Hardhat cache)
```

## Features

- **Create**: upload an image and metadata, pay the 0.0001 ETH creation fee, optional dev buy
- **Swap**: buy and sell on a constant-product bonding curve with a 1% protocol fee
- **Hot**: ranked by page views, holders, volume and trade count
- **Trending**: ranked by 5m/15m momentum, volume spikes and launch recency
- **Community**: holders and comments on each coin page
- **History** and **Bookmarks** per wallet

## API

| Method | Path                           | Description                         |
| ------ | ------------------------------ | ----------------------------------- |
| GET    | `/api/config`                  | Network and fee configuration       |
| GET    | `/api/wallets`                 | Demo wallets                        |
| GET    | `/api/wallets/:address`        | ETH and coin balances               |
| GET    | `/api/coins?sort=all\|hot\|trending` | Coin list                     |
| GET    | `/api/coins/search?q=`         | Search by name, symbol or address   |
| POST   | `/api/coins`                   | Create a coin (multipart)           |
| GET    | `/api/coins/:address`          | Coin details                        |
| GET    | `/api/coins/:address/quote`    | Swap quote (`side`, `amount`)       |
| GET    | `/api/coins/:address/holders`  | Top holders                         |
| GET    | `/api/coins/:address/comments` | Comments                            |
| POST   | `/api/coins/:address/comments` | Add a comment                       |
| POST   | `/api/coins/:address/view`     | Record a page view                  |
| GET    | `/api/trades?wallet=`          | Recent trades                       |
| POST   | `/api/trades`                  | Execute a buy or sell               |
| GET    | `/api/bookmarks?wallet=`       | Bookmarked coins                    |
| POST   | `/api/bookmarks`               | Toggle a bookmark                   |
| GET    | `/api/media/:id`               | Uploaded coin images                |

## License

[MIT](LICENSE)
