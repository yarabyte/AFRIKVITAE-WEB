import { formatXAF } from "@/lib/format";
import { cn } from "@/lib/utils";

type PriceTagProps = {
  amount: number;
  className?: string;
  suffix?: string;
};

export function PriceTag({ amount, className, suffix }: PriceTagProps) {
  return (
    <span className={cn("text-on-surface font-mono text-sm font-semibold tabular-nums", className)}>
      {formatXAF(amount)}
      {suffix ? (
        <span className="text-on-surface-variant ml-1 font-sans text-sm font-normal">{suffix}</span>
      ) : null}
    </span>
  );
}
