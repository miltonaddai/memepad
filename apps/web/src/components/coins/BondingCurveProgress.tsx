import { cn, formatAmount } from "@/lib/utils";

interface BondingCurveProgressProps {
  percent: number;
  ethRaised: number;
  className?: string;
}

export function BondingCurveProgress({ percent, ethRaised, className }: BondingCurveProgressProps) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-base text-muted-foreground">Bonding curve</span>
        <span className="text-lg text-white tabular-nums">{clamped.toFixed(2)}%</span>
      </div>

      <div
        className="h-2.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label="Bonding curve progress"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        <span className="text-white">{formatAmount(ethRaised) ?? "0"} ETH</span> in bonding curve
      </p>
    </div>
  );
}
