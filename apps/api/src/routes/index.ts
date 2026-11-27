import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { z } from "zod";
import { parseEther } from "@memepad/shared";
import type { Market } from "../services/market.js";
import { badRequest, notFound } from "../errors.js";

type Handler = (req: Request, res: Response) => unknown;

const wrap =
  (handler: Handler) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      handler(req, res);
    } catch (err) {
      next(err);
    }
  };

const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Invalid address");
const side = z.enum(["buy", "sell"]);
const amount = z.string().min(1).max(64);
const optionalLink = z
  .string()
  .max(200)
  .optional()
  .transform((value) => value?.trim() || undefined);

const createCoinSchema = z.object({
  name: z.string().trim().min(1).max(32),
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .transform((value) => value.toUpperCase()),
  description: z.string().trim().min(1).max(500),
  creator: address,
  devBuy: z.string().optional(),
  telegram: optionalLink,
  twitter: optionalLink,
  website: optionalLink,
});

export function createRouter(market: Market): Router {
  const router = Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

  router.get("/config", wrap((_req, res) => res.json({ config: market.config() })));

  router.get("/wallets", wrap((_req, res) => res.json({ accounts: market.accounts() })));

  router.get(
    "/wallets/:address",
    wrap((req, res) => res.json({ balances: market.balances(address.parse(req.params.address)) })),
  );

  router.get(
    "/coins",
    wrap((req, res) => res.json({ coins: market.listCoins(String(req.query.sort ?? "all")) })),
  );

  router.get(
    "/coins/search",
    wrap((req, res) => res.json({ coins: market.searchCoins(String(req.query.q ?? "")) })),
  );

  router.post(
    "/coins",
    upload.single("image"),
    wrap((req, res) => {
      const body = createCoinSchema.parse(req.body);
      if (!req.file) throw badRequest("Image is required");

      let devBuyWei = 0n;
      if (body.devBuy?.trim()) {
        try {
          devBuyWei = parseEther(body.devBuy);
        } catch {
          throw badRequest("Invalid dev buy amount");
        }
      }

      const coin = market.createCoin({
        ...body,
        devBuyWei,
        image: { data: req.file.buffer, mimeType: req.file.mimetype },
      });
      res.status(201).json({ coin, balances: market.balances(body.creator) });
    }),
  );

  router.get(
    "/coins/:address",
    wrap((req, res) => {
      const coin = market.getCoin(req.params.address);
      if (!coin) throw notFound("Coin not found");
      res.json({ coin });
    }),
  );

  router.get(
    "/coins/:address/holders",
    wrap((req, res) => res.json({ holders: market.holders(req.params.address) })),
  );

  router.get(
    "/coins/:address/quote",
    wrap((req, res) => {
      const query = z.object({ side, amount }).parse(req.query);
      res.json({ quote: market.quote(req.params.address, query.side, query.amount) });
    }),
  );

  router.get(
    "/coins/:address/comments",
    wrap((req, res) => res.json({ comments: market.comments(req.params.address) })),
  );

  router.post(
    "/coins/:address/comments",
    wrap((req, res) => {
      const body = z.object({ wallet: address, body: z.string().min(1).max(500) }).parse(req.body);
      const comment = market.addComment(req.params.address, body.wallet, body.body);
      res.status(201).json({ comment });
    }),
  );

  router.post(
    "/coins/:address/view",
    wrap((req, res) => {
      const body = z.object({ viewerKey: z.string().min(1).max(128) }).parse(req.body);
      market.recordView(req.params.address, body.viewerKey);
      res.status(204).send();
    }),
  );

  router.get(
    "/trades",
    wrap((req, res) => {
      const wallet = req.query.wallet ? address.parse(String(req.query.wallet)) : undefined;
      res.json({ trades: market.trades(wallet) });
    }),
  );

  router.post(
    "/trades",
    wrap((req, res) => {
      const body = z.object({ wallet: address, coinAddress: address, side, amount }).parse(req.body);
      const result = market.swap(body.wallet, body.coinAddress, body.side, body.amount);
      res.status(201).json(result);
    }),
  );

  router.get(
    "/bookmarks",
    wrap((req, res) => res.json({ coins: market.bookmarks(address.parse(String(req.query.wallet ?? ""))) })),
  );

  router.post(
    "/bookmarks",
    wrap((req, res) => {
      const body = z.object({ wallet: address, coinAddress: address }).parse(req.body);
      res.json({ bookmarked: market.toggleBookmark(body.wallet, body.coinAddress) });
    }),
  );

  router.get(
    "/media/:id",
    wrap((req, res) => {
      const media = market.getMedia(req.params.id);
      if (!media) throw notFound("Media not found");
      res.setHeader("Content-Type", media.mimeType);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.send(media.data);
    }),
  );

  return router;
}
