import { cn } from "@/lib/utils";

type StatTileProps = {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
};

export function StatTile({ label, value, hint, className }: StatTileProps) {
  return (
    <div
      className={cn(
        "bg-surface-container-lowest ring-outline-variant/40 rounded-lg p-4 shadow-sm ring-1",
        className,
      )}
    >
      <p className="text-on-surface-variant text-sm font-semibold">{label}</p>
      <p className="text-on-surface mt-1 font-mono text-xl font-bold tabular-nums">{value}</p>
      {hint ? <p className="text-on-surface-variant mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}
