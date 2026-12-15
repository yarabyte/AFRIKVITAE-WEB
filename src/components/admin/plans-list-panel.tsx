"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PlanListItem = {
  id: string;
  code: string;
  audience: "CANDIDATE" | "RECRUITER";
  nameFr: string;
  priceFormatted: string;
  intervalLabelFr: string;
  isActive: boolean;
  isDefaultFree: boolean;
  activeSubscriptions: number;
  revisionCount: number;
  quotas: Array<{ key: string; labelFr: string; displayFr: string }>;
};

type PlansListPanelProps = {
  items: PlanListItem[];
  canEdit: boolean;
};

function planInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

export function PlansListPanel({ items, canEdit }: PlansListPanelProps) {
  const [audience, setAudience] = useState<"RECRUITER" | "CANDIDATE">("RECRUITER");
  const filtered = useMemo(() => items.filter((p) => p.audience === audience), [items, audience]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 className="font-heading text-on-surface text-sm font-semibold tracking-wide uppercase">
          Plans
        </h2>
        <p className="text-on-surface-variant text-xs">
          {`${filtered.length.toLocaleString("fr-FR")} plan${filtered.length === 1 ? "" : "s"} · ${audience === "RECRUITER" ? "Recruteurs" : "Candidats"}`}
        </p>
      </div>

      <div className="border-outline-variant/70 bg-surface-container-lowest rounded-xl border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="border-outline-variant/70 bg-surface-container-low inline-flex rounded-lg border p-1"
            role="group"
            aria-label="Audience"
          >
            {(
              [
                { value: "RECRUITER", label: "Recruteurs" },
                { value: "CANDIDATE", label: "Candidats" },
              ] as const
            ).map((item) => {
              const active = audience === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setAudience(item.value)}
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
          </div>
          {canEdit ? (
            <Button asChild size="sm">
              <Link href="/admin/tarifs/nouveau">
                <Plus className="size-3.5" aria-hidden />
                Nouveau plan
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="border-outline-variant/70 bg-surface-container-lowest overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-outline-variant/60 border-b">
                {["Plan", "Prix", "Période", "Statut", "Abonnements", "Quotas clés", ""].map(
                  (label) => (
                    <th
                      key={label || "actions"}
                      className="bg-surface-container-low text-on-surface-variant h-11 px-4 text-xs font-semibold tracking-wide uppercase"
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((plan) => (
                <tr
                  key={plan.id}
                  className="border-outline-variant/50 hover:bg-surface-container-low/80 border-b align-top last:border-0"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="bg-secondary-container/40 font-heading text-secondary inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                        aria-hidden
                      >
                        {planInitials(plan.nameFr)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-on-surface font-medium">{plan.nameFr}</div>
                        <div className="text-on-surface-variant font-mono text-xs">{plan.code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-on-surface px-4 py-3 font-mono text-sm font-semibold tabular-nums">
                    {plan.priceFormatted}
                  </td>
                  <td className="text-on-surface-variant px-4 py-3">{plan.intervalLabelFr}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={plan.isActive ? "available" : "pending"}>
                        {plan.isActive ? "Actif" : "Inactif"}
                      </Badge>
                      {plan.isDefaultFree ? <Badge variant="outline">Gratuit défaut</Badge> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-on-surface font-mono text-sm font-semibold tabular-nums">
                      {plan.activeSubscriptions.toLocaleString("fr-FR")}
                    </span>
                    <div className="text-on-surface-variant mt-0.5 text-xs">
                      {plan.revisionCount} révision{plan.revisionCount > 1 ? "s" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ul className="text-on-surface-variant space-y-0.5 text-xs">
                      {plan.quotas.slice(0, 4).map((q) => (
                        <li key={q.key}>
                          {q.labelFr} :{" "}
                          <span className="text-on-surface font-mono">{q.displayFr}</span>
                        </li>
                      ))}
                      {plan.quotas.length > 4 ? <li>…</li> : null}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/tarifs/${plan.id}`}>
                        {canEdit ? "Modifier" : "Voir"}
                        <ChevronRight className="size-3.5" aria-hidden />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <p className="text-on-surface text-sm font-medium">Aucun plan</p>
                    <p className="text-on-surface-variant mt-1 text-sm">
                      Aucun plan pour cette audience.
                    </p>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
