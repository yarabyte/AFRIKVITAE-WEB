"use client";

import { Search } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { CsvDownloadButton } from "@/components/admin/csv-download-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FilterOption = { value: string; label: string };

type AdminListToolbarProps = {
  searchPlaceholder?: string;
  filters?: Array<{
    key: string;
    label: string;
    options: FilterOption[];
    allLabel?: string;
  }>;
  exportHref?: string;
  total?: number;
};

export function AdminListToolbar({
  searchPlaceholder = "Rechercher…",
  filters = [],
  exportHref,
  total,
}: AdminListToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function updateParams(mutate: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams.toString());
    mutate(next);
    next.delete("page");
    startTransition(() => {
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  }

  return (
    <div
      className={cn(
        "border-outline-variant/70 bg-surface-container-lowest rounded-xl border p-4 sm:p-5",
        pending && "pointer-events-none opacity-70",
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-[220px] flex-1 space-y-1.5">
            <Label htmlFor="admin-q" className="text-on-surface-variant text-xs">
              Recherche
            </Label>
            <div className="relative">
              <Search
                className="text-on-surface-variant pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                id="admin-q"
                key={searchParams.get("q") ?? ""}
                name="q"
                defaultValue={searchParams.get("q") ?? ""}
                placeholder={searchPlaceholder}
                disabled={pending}
                className="h-9 pl-9"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const value = (e.target as HTMLInputElement).value.trim();
                    updateParams((p) => {
                      if (value) p.set("q", value);
                      else p.delete("q");
                    });
                  }
                }}
              />
            </div>
          </div>
          {filters.map((filter) => (
            <div key={filter.key} className="space-y-1.5">
              <Label htmlFor={`filter-${filter.key}`} className="text-on-surface-variant text-xs">
                {filter.label}
              </Label>
              <select
                id={`filter-${filter.key}`}
                className="border-input bg-surface-container-lowest focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full min-w-[150px] rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                defaultValue={searchParams.get(filter.key) ?? ""}
                disabled={pending}
                onChange={(e) => {
                  const value = e.target.value;
                  updateParams((p) => {
                    if (value) p.set(filter.key, value);
                    else p.delete(filter.key);
                  });
                }}
              >
                <option value="">{filter.allLabel ?? "Tous"}</option>
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:pb-0.5">
            {typeof total === "number" ? (
              <p className="bg-surface-container-low text-on-surface-variant rounded-md px-2.5 py-1.5 text-sm tabular-nums">
                <span className="text-on-surface font-mono font-semibold">
                  {total.toLocaleString("fr-FR")}
                </span>
                {` résultat${total === 1 ? "" : "s"}`}
              </p>
            ) : null}
            {exportHref ? <CsvDownloadButton href={exportHref} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
