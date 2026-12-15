import Link from "next/link";

import { cn } from "@/lib/utils";

type QuotaBannerProps = {
  planLabel: string;
  used: number;
  limit: number;
  unitLabel: string;
  ctaHref?: string;
  ctaLabel?: string;
  className?: string;
};

export function QuotaBanner({
  planLabel,
  used,
  limit,
  unitLabel,
  ctaHref = "/tarifs",
  ctaLabel = "Passer Premium",
  className,
}: QuotaBannerProps) {
  return (
    <div
      className={cn(
        "bg-secondary-container/30 ring-secondary/20 flex flex-col gap-3 rounded-lg px-4 py-3 ring-1 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="text-on-surface text-sm">
        <span className="font-semibold">{planLabel}</span>
        {" · "}
        <span className="font-mono tabular-nums">
          {used}/{limit}
        </span>{" "}
        {unitLabel}
      </p>
      <Link
        href={ctaHref}
        className="bg-secondary-container text-on-secondary-container inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
