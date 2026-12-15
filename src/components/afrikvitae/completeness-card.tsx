import { cn } from "@/lib/utils";

type CompletenessCardProps = {
  percent: number;
  title?: string;
  hint?: string;
  className?: string;
};

export function CompletenessCard({
  percent,
  title = "Complétude du profil",
  hint,
  className,
}: CompletenessCardProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={cn(
        "bg-surface-container-lowest ring-outline-variant/40 rounded-lg p-4 ring-1",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-heading text-on-surface text-base font-semibold">{title}</h3>
        <span className="text-primary font-mono text-sm tabular-nums">{clamped}&nbsp;%</span>
      </div>
      <div
        className="bg-surface-container-high mt-3 h-2 overflow-hidden rounded-full"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-[var(--animate-duration-state)]"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {hint ? <p className="text-on-surface-variant mt-2 text-sm">{hint}</p> : null}
    </div>
  );
}
