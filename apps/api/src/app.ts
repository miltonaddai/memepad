import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { CHAIN_ID } from "@memepad/shared";
import { errorHandler } from "./middleware/errorHandler.js";
import { createRouter } from "./routes/index.js";
import type { Market } from "./services/market.js";

export function createApp(market: Market): Express {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", chainId: CHAIN_ID, blockNumber: market.ledger.blockNumber });
  });

  app.use("/api", createRouter(market));
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(errorHandler);

  return app;
}
