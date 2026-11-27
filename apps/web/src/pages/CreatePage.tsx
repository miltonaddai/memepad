import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Plus, Upload, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { COIN_SUPPLY, createPool, formatEther, parseEther, quoteBuy, weiToNumber } from "@memepad/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { createCoin } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useWallet } from "@/context/WalletContext";
import { cn, formatAmount, toWei } from "@/lib/utils";

const DEV_BUY_PRESETS = ["0.01", "0.05", "0.1", "0.5"] as const;

function parseDevBuyWei(value: string): bigint | null {
  const trimmed = value.trim();
  if (!trimmed) return 0n;
  try {
    return parseEther(trimmed);
  } catch {
    return null;
  }
}

export function CreatePage() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const { address, ethBalance, network, applyBalances } = useWallet();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [telegram, setTelegram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [website, setWebsite] = useState("");
  const [devBuyEth, setDevBuyEth] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const creationFeeWei = toWei(network?.creationFee);
  const devBuyWei = parseDevBuyWei(devBuyEth);

  const estimatedCoins = useMemo(() => {
    if (devBuyWei == null || devBuyWei <= 0n) return null;
    return weiToNumber(quoteBuy(createPool(), devBuyWei).coinsOut);
  }, [devBuyWei]);

  const estimatedSupplyPercent =
    estimatedCoins != null && estimatedCoins > 0 ? (estimatedCoins / COIN_SUPPLY) * 100 : null;

  const handleImageChange = (file: File) => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!address) return;

    if (!name.trim() || !symbol.trim() || !description.trim() || !image) {
      showError("Please fill in all required fields and upload an image.");
      return;
    }

    if (devBuyWei == null) {
      showError("Enter a valid dev buy amount in ETH.");
      return;
    }

    if (toWei(ethBalance) < creationFeeWei + devBuyWei) {
      showError("Insufficient ETH for the creation fee and dev buy.");
      return;
    }

    setLoading(true);
    try {
      const { coin, balances } = await createCoin({
        name: name.trim(),
        symbol: symbol.trim(),
        description: description.trim(),
        image,
        creator: address,
        devBuy: devBuyWei > 0n ? formatEther(devBuyWei) : undefined,
        telegram,
        twitter,
        website,
      });
      applyBalances(balances);
      const buyNote = devBuyWei > 0n ? " Your dev buy is complete." : "";
      showSuccess(`${coin.symbol} created successfully!${buyNote}`);
      navigate(`/coin/${coin.address}`, { state: { coin }, replace: true });
    } catch (error) {
      showError(error instanceof Error ? error.message : "Failed to create coin.");
    } finally {
      setLoading(false);
    }
  };

  const submitLabel = loading ? "Creating..." : "Create Coin";

  return (
    <>
      <LoadingOverlay
        open={loading}
        title="Creating coin"
        message="Saving your image and deploying your coin..."
      />

      <div className="mt-8 space-y-8 md:mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-4xl text-white md:text-5xl"
          >
            Create Coin
          </motion.h1>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              size="lg"
              onClick={() => void handleSubmit()}
              disabled={loading || !address}
              className="w-full sm:w-auto"
            >
              {submitLabel}
              <Check className="h-5 w-5" />
            </Button>
          </motion.div>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="Funny"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-accent"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="symbol">Ticker/Symbol</Label>
              <Input
                id="symbol"
                placeholder="FUNNY"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Tell the world about your meme coin..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[200px]"
                disabled={loading}
              />
              <p className="text-lg text-muted-foreground">
                Total supply:{" "}
                <span className="text-accent">
                  {COIN_SUPPLY.toLocaleString()}
                  {symbol ? ` ${symbol}` : " coins"}
                </span>
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
              <div>
                <Label htmlFor="devBuy">Dev buy (optional)</Label>
                <p className="mt-1 text-base text-muted-foreground">
                  Buy coins from the bonding curve immediately after launch.
                </p>
              </div>
              <div className="relative">
                <Input
                  id="devBuy"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={devBuyEth}
                  onChange={(e) => setDevBuyEth(e.target.value)}
                  className="pr-16 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  disabled={loading}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-lg text-muted-foreground">
                  ETH
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {DEV_BUY_PRESETS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn(
                      "border-border text-muted-foreground hover:border-accent hover:text-accent",
                      devBuyEth === preset && "border-accent text-accent",
                    )}
                    onClick={() => setDevBuyEth(preset)}
                    disabled={loading}
                  >
                    {preset} ETH
                  </Button>
                ))}
              </div>
              {estimatedCoins != null && (
                <p className="text-base text-muted-foreground">
                  You receive ~{" "}
                  <span className="text-accent">
                    {formatAmount(estimatedCoins, 2)} {symbol || "coins"}
                  </span>
                  {estimatedSupplyPercent != null && (
                    <span> ({estimatedSupplyPercent.toFixed(2)}% of supply)</span>
                  )}
                </p>
              )}
              {devBuyWei == null && devBuyEth.trim() !== "" && (
                <p className="text-base text-destructive">Enter a valid ETH amount.</p>
              )}
              <p className="text-sm text-muted-foreground">
                Creation fee: {network?.creationFee ?? "—"} ETH
                {devBuyWei != null && devBuyWei > 0n && (
                  <span> · Dev buy: {formatEther(devBuyWei)} ETH</span>
                )}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="relative">
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                disabled={loading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageChange(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file?.type.startsWith("image/")) handleImageChange(file);
                }}
                disabled={loading}
                className="flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-muted transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {preview ? (
                  <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 px-4 text-center text-muted-foreground">
                    <Plus className="h-16 w-16" />
                    <span className="flex items-center gap-2 text-lg">
                      <Upload className="h-4 w-4" />
                      Drop image or click to upload
                    </span>
                    <span className="text-base">Supported formats: JPG, PNG, GIF, WEBP</span>
                  </div>
                )}
              </button>
              {preview && (
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={handleRemoveImage}
                  disabled={loading}
                  className="absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/70 text-destructive transition-colors hover:bg-black/90 disabled:cursor-not-allowed"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </motion.div>
        </div>

        <Separator />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-5"
        >
          <h2 className="text-2xl text-white">Optional</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="telegram">Telegram Link</Label>
              <Input
                id="telegram"
                placeholder="https://t.me/..."
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website Link</Label>
              <Input
                id="website"
                placeholder="https://..."
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="twitter">X Link</Label>
              <Input
                id="twitter"
                placeholder="https://x.com/..."
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}
