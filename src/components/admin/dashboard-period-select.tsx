"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DashboardPeriodPreset } from "@/lib/period";
import { cn } from "@/lib/utils";

const PRESETS: Array<{ value: Exclude<DashboardPeriodPreset, "custom">; label: string }> = [
  { value: "7d", label: "7 jours" },
  { value: "30d", label: "30 jours" },
  { value: "90d", label: "90 jours" },
];

type DashboardPeriodSelectProps = {
  preset: DashboardPeriodPreset;
  fromDate: string;
  toDate: string;
};

export function DashboardPeriodSelect({ preset, fromDate, toDate }: DashboardPeriodSelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function navigate(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    startTransition(() => {
      router.push(`/admin?${params.toString()}`);
    });
  }

  return (
    <div className={cn("flex flex-col gap-3", pending && "pointer-events-none opacity-70")}>
      <div
        className="border-outline-variant/70 bg-surface-container-low inline-flex flex-wrap rounded-lg border p-1"
        role="group"
        aria-label="Période"
      >
        {PRESETS.map((item) => {
          const active = preset === item.value;
          return (
            <button
              key={item.value}
              type="button"
              disabled={pending}
              onClick={() =>
                navigate({
                  preset: item.value,
                  from: null,
                  to: null,
                })
              }
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-100",
                active
                  ? "bg-surface-container-lowest text-on-surface shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface",
              )}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            navigate({
              preset: "custom",
              from: fromDate,
              to: toDate,
            })
          }
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-100",
            preset === "custom"
              ? "bg-surface-container-lowest text-on-surface shadow-sm"
              : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          Personnalisé
        </button>
      </div>

      {preset === "custom" ? (
        <form
          className="border-outline-variant/70 bg-surface-container-lowest flex flex-wrap items-end gap-3 rounded-lg border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            navigate({
              preset: "custom",
              from: String(form.get("from") ?? ""),
              to: String(form.get("to") ?? ""),
            });
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="admin-from" className="text-xs">
              Du
            </Label>
            <Input
              id="admin-from"
              name="from"
              type="date"
              defaultValue={fromDate}
              required
              className="h-9 w-auto"
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="admin-to" className="text-xs">
              Au
            </Label>
            <Input
              id="admin-to"
              name="to"
              type="date"
              defaultValue={toDate}
              required
              className="h-9 w-auto"
            />
          </div>
          <Button type="submit" size="sm" disabled={pending}>
            Appliquer
          </Button>
        </form>
      ) : null}
    </div>
  );
}
