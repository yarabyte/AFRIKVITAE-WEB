"use client";

import { TicketPercent } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createPromoAction, setPromoActiveAction } from "@/app/admin/tarifs/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PlanOption = { id: string; code: string; nameFr: string };

type PromoItem = {
  id: string;
  code: string;
  discountType: "PERCENT" | "AMOUNT";
  discountValue: number;
  discountLabelFr: string;
  planId: string | null;
  planCode: string | null;
  planNameFr: string | null;
  startsAtLabelFr: string;
  endsAtLabelFr: string;
  maxRedemptions: number | null;
  redemptionCount: number;
  isActive: boolean;
};

type PromoCodesPanelProps = {
  canEdit: boolean;
  plans: PlanOption[];
  promos: PromoItem[];
};

function toDatetimeLocalValue(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromoCodesPanel({ canEdit, plans, promos }: PromoCodesPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [planId, setPlanId] = useState("");
  const [startsAt, setStartsAt] = useState(() => toDatetimeLocalValue());
  const [endsAt, setEndsAt] = useState(() => {
    const end = new Date();
    end.setDate(end.getDate() + 30);
    return toDatetimeLocalValue(end);
  });
  const [maxRedemptions, setMaxRedemptions] = useState("");

  function createPromo() {
    setError(null);
    setMessage(null);
    const value = Number.parseInt(discountValue, 10);
    if (Number.isNaN(value)) {
      setError("Valeur de réduction invalide.");
      return;
    }

    startTransition(async () => {
      const result = await createPromoAction({
        code,
        discountType,
        discountValue: value,
        planId: planId || null,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        maxRedemptions: maxRedemptions ? Number.parseInt(maxRedemptions, 10) : null,
        isActive: true,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage("Code promo créé.");
      setCode("");
      router.refresh();
    });
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 className="font-heading text-on-surface text-sm font-semibold tracking-wide uppercase">
          Codes promo
        </h2>
        <p className="text-on-surface-variant text-xs">
          Réduction en pourcentage ou montant XAF, optionnellement limitée à un plan.
        </p>
      </div>

      {canEdit ? (
        <div
          className={cn(
            "border-outline-variant/70 bg-surface-container-lowest rounded-xl border p-4 sm:p-5",
            pending && "pointer-events-none opacity-70",
          )}
        >
          <div className="mb-4 flex items-center gap-2">
            <span className="bg-secondary-container/40 text-secondary inline-flex size-8 items-center justify-center rounded-lg">
              <TicketPercent className="size-4" aria-hidden />
            </span>
            <p className="text-on-surface text-sm font-medium">Créer un code</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="promo-code" className="text-on-surface-variant text-xs">
                Code
              </Label>
              <Input
                id="promo-code"
                value={code}
                disabled={pending}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-type" className="text-on-surface-variant text-xs">
                Type
              </Label>
              <select
                id="promo-type"
                className="border-input bg-surface-container-lowest focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                value={discountType}
                disabled={pending}
                onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "AMOUNT")}
              >
                <option value="PERCENT">Pourcentage</option>
                <option value="AMOUNT">Montant XAF</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-value" className="text-on-surface-variant text-xs">
                Valeur
              </Label>
              <Input
                id="promo-value"
                type="number"
                value={discountValue}
                disabled={pending}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-plan" className="text-on-surface-variant text-xs">
                Plan (optionnel)
              </Label>
              <select
                id="promo-plan"
                className="border-input bg-surface-container-lowest focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                value={planId}
                disabled={pending}
                onChange={(e) => setPlanId(e.target.value)}
              >
                <option value="">Tous les plans payants</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFr} ({p.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-start" className="text-on-surface-variant text-xs">
                Début
              </Label>
              <Input
                id="promo-start"
                type="datetime-local"
                value={startsAt}
                disabled={pending}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-end" className="text-on-surface-variant text-xs">
                Fin
              </Label>
              <Input
                id="promo-end"
                type="datetime-local"
                value={endsAt}
                disabled={pending}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-max" className="text-on-surface-variant text-xs">
                Utilisations max (vide = illimité)
              </Label>
              <Input
                id="promo-max"
                type="number"
                min={1}
                value={maxRedemptions}
                disabled={pending}
                onChange={(e) => setMaxRedemptions(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                size="sm"
                disabled={pending || !code.trim()}
                onClick={createPromo}
              >
                Créer le code
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="border-error/30 bg-error/5 text-error rounded-md border px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="border-tertiary/30 bg-tertiary/5 text-tertiary rounded-md border px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}

      <div className="border-outline-variant/70 bg-surface-container-lowest overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-outline-variant/60 border-b">
                {["Code", "Réduction", "Plan", "Période", "Usage", "Statut", ""].map((label) => (
                  <th
                    key={label || "actions"}
                    className="bg-surface-container-low text-on-surface-variant h-11 px-4 text-xs font-semibold tracking-wide uppercase"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {promos.map((promo) => (
                <tr
                  key={promo.id}
                  className="border-outline-variant/50 hover:bg-surface-container-low/80 border-b last:border-0"
                >
                  <td className="text-on-surface px-4 py-3 font-mono text-sm font-semibold">
                    {promo.code}
                  </td>
                  <td className="text-on-surface px-4 py-3 font-mono tabular-nums">
                    {promo.discountLabelFr}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-on-surface">{promo.planNameFr ?? "Tous"}</span>
                    {promo.planCode ? (
                      <div className="text-on-surface-variant font-mono text-xs">
                        {promo.planCode}
                      </div>
                    ) : null}
                  </td>
                  <td className="text-on-surface-variant px-4 py-3 text-xs">
                    {promo.startsAtLabelFr}
                    <br />→ {promo.endsAtLabelFr}
                  </td>
                  <td className="text-on-surface px-4 py-3 font-mono tabular-nums">
                    {promo.redemptionCount}
                    {promo.maxRedemptions !== null ? ` / ${promo.maxRedemptions}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={promo.isActive ? "available" : "pending"}>
                      {promo.isActive ? "Actif" : "Inactif"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canEdit ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await setPromoActiveAction(promo.id, !promo.isActive);
                            router.refresh();
                          })
                        }
                      >
                        {promo.isActive ? "Désactiver" : "Activer"}
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
              {promos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <p className="text-on-surface text-sm font-medium">Aucun code promo</p>
                    <p className="text-on-surface-variant mt-1 text-sm">
                      Créez un code pour appliquer une réduction.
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
