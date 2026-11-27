import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "h-8 w-8 border-[3px]",
  md: "h-12 w-12 border-4",
  lg: "h-16 w-16 border-4",
} as const;

interface NeonSpinnerProps {
  size?: keyof typeof sizeClasses;
  className?: string;
  label?: string;
}

export function NeonSpinner({ size = "md", className, label }: NeonSpinnerProps) {
  return (
    <div
      className={cn("flex flex-col items-center gap-4", className)}
      role="status"
      aria-live="polite"
      aria-label={label ?? "Loading"}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block animate-spin rounded-full border-accent border-t-transparent shadow-[0_0_12px_rgba(213,253,81,0.45)]",
          sizeClasses[size],
        )}
      />
      {label ? <p className="text-lg text-muted-foreground">{label}</p> : null}
    </div>
  );
}
