"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AdminPaginationProps = {
  page: number;
  totalPages: number;
};

export function AdminPagination({ page, totalPages }: AdminPaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  function hrefFor(target: number) {
    const next = new URLSearchParams(searchParams.toString());
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div className="border-outline-variant/70 bg-surface-container-lowest flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <p className="text-on-surface-variant text-sm tabular-nums">
        Page <span className="text-on-surface font-mono font-semibold">{page}</span>
        {" / "}
        <span className="text-on-surface font-mono">{totalPages}</span>
      </p>
      <div className="flex gap-2">
        <Button
          asChild
          variant="outline"
          size="sm"
          className={cn(page <= 1 && "pointer-events-none opacity-50")}
          disabled={page <= 1}
        >
          <Link href={hrefFor(page - 1)} aria-disabled={page <= 1}>
            <ChevronLeft className="size-4" aria-hidden />
            Précédent
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className={cn(page >= totalPages && "pointer-events-none opacity-50")}
          disabled={page >= totalPages}
        >
          <Link href={hrefFor(page + 1)} aria-disabled={page >= totalPages}>
            Suivant
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}
