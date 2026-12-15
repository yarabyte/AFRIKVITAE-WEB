import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type PremiumLockProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  ctaHref?: string;
  ctaLabel?: string;
  className?: string;
};

export function PremiumLock({
  children,
  title = "Contenu Premium",
  description = "Passez à une formule supérieure pour accéder à cette information.",
  ctaHref = "/tarifs",
  ctaLabel = "Voir les formules",
  className,
}: PremiumLockProps) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg", className)}>
      <div className="pointer-events-none blur-sm select-none" aria-hidden>
        {children}
      </div>
      <div className="bg-surface/80 absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center backdrop-blur-[2px]">
        <p className="font-heading text-on-surface text-base font-semibold">{title}</p>
        <p className="text-on-surface-variant max-w-sm text-sm">{description}</p>
        <Link
          href={ctaHref}
          className="bg-secondary-container text-on-secondary-container inline-flex rounded-md px-4 py-2 text-sm font-semibold"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}
