import "dotenv/config";
import { APP_NAME } from "@memepad/shared";
import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createSeededMarket, startSimulator } from "./seed/seed.js";

const env = loadEnv();
const market = createSeededMarket({ seed: env.SEED });
const app = createApp(market);

app.listen(env.PORT, () => {
  console.log(`${APP_NAME} API listening on http://localhost:${env.PORT}`);
  console.log(
    `Loaded ${market.store.coins.size} coins, ${market.store.trades.length} trades, ${market.accounts().length} wallets`,
  );
  startSimulator(market, env.SIMULATOR_INTERVAL_MS, env.SEED);
});
