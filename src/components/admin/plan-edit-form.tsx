"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createPlanAction, updatePlanAction } from "@/app/admin/tarifs/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  BOOLEAN_PLAN_KEYS,
  PLAN_INTERVALS,
  quotaKeysForAudience,
  QUOTA_KEY_LABELS_FR,
} from "@/schemas/admin-plans";
import { formatXAF } from "@/lib/format";

export type PlanEditInitial = {
  id?: string;
  code: string;
  audience: "CANDIDATE" | "RECRUITER";
  nameFr: string;
  nameEn: string;
  descriptionFr: string;
  priceAmount: number;
  interval: "NONE" | "MONTH" | "YEAR" | "ONE_TIME";
  isActive: boolean;
  sortOrder: number;
  isDefaultFree: boolean;
  quotas: Array<{ key: string; value: number; isBoolean?: boolean }>;
};

type PlanEditFormProps = {
  mode: "create" | "edit";
  canEdit: boolean;
  initial: PlanEditInitial;
};

export function PlanEditForm({ mode, canEdit, initial }: PlanEditFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [code, setCode] = useState(initial.code);
  const [audience, setAudience] = useState(initial.audience);
  const [nameFr, setNameFr] = useState(initial.nameFr);
  const [nameEn, setNameEn] = useState(initial.nameEn);
  const [descriptionFr, setDescriptionFr] = useState(initial.descriptionFr);
  const [priceAmount, setPriceAmount] = useState(String(initial.priceAmount));
  const [interval, setInterval] = useState(initial.interval);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [sortOrder, setSortOrder] = useState(String(initial.sortOrder));
  const [isDefaultFree, setIsDefaultFree] = useState(initial.isDefaultFree);
  const [note, setNote] = useState("");
  const [quotas, setQuotas] = useState(() => {
    const keys = quotaKeysForAudience(initial.audience);
    const map = new Map(initial.quotas.map((q) => [q.key, q.value]));
    return keys.map((key) => ({
      key,
      value: map.get(key) ?? 0,
      isBoolean: BOOLEAN_PLAN_KEYS.has(key),
    }));
  });

  function onAudienceChange(next: "CANDIDATE" | "RECRUITER") {
    setAudience(next);
    const keys = quotaKeysForAudience(next);
    const map = new Map(quotas.map((q) => [q.key, q.value]));
    setQuotas(
      keys.map((key) => ({
        key,
        value: map.get(key) ?? 0,
        isBoolean: BOOLEAN_PLAN_KEYS.has(key),
      })),
    );
  }

  function setQuotaValue(key: string, value: number) {
    setQuotas((prev) => prev.map((q) => (q.key === key ? { ...q, value } : q)));
  }

  function submit() {
    setError(null);
    setMessage(null);
    const price = Number.parseInt(priceAmount, 10);
    const order = Number.parseInt(sortOrder, 10);
    if (Number.isNaN(price) || Number.isNaN(order)) {
      setError("Prix et ordre doivent être des nombres entiers.");
      return;
    }

    const payload = {
      ...(mode === "edit" && initial.id ? { id: initial.id } : {}),
      ...(mode === "create" ? { code: code.trim().toUpperCase(), audience } : {}),
      nameFr: nameFr.trim(),
      nameEn: nameEn.trim(),
      descriptionFr: descriptionFr.trim(),
      priceAmount: price,
      interval,
      isActive,
      sortOrder: order,
      isDefaultFree,
      quotas: quotas.map((q) => ({ key: q.key, value: q.value })),
      note: note.trim() || undefined,
    };

    startTransition(async () => {
      const result =
        mode === "edit" ? await updatePlanAction(payload) : await createPlanAction(payload);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage(
        mode === "edit"
          ? "Plan enregistré. Les abonnements en cours ne sont pas recalculés."
          : "Plan créé.",
      );
      if (mode === "create" && result.id) {
        router.push(`/admin/tarifs/${result.id}`);
        return;
      }
      router.refresh();
    });
  }

  const readOnly = !canEdit;

  return (
    <div className="space-y-6">
      {mode === "edit" ? (
        <div
          className="border-secondary/40 bg-secondary-container/20 text-on-surface rounded-md border px-3 py-2 text-sm"
          role="status"
        >
          Un changement de prix n&apos;affecte pas les abonnements déjà payés : le montant reste
          figé sur le paiement. Le prochain checkout utilisera {formatXAF(Number(priceAmount) || 0)}
          .
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="plan-code">Code</Label>
          <Input
            id="plan-code"
            value={code}
            disabled={readOnly || mode === "edit" || pending}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-audience">Audience</Label>
          <select
            id="plan-audience"
            className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            value={audience}
            disabled={readOnly || mode === "edit" || pending}
            onChange={(e) => onAudienceChange(e.target.value as "CANDIDATE" | "RECRUITER")}
          >
            <option value="RECRUITER">Recruteur</option>
            <option value="CANDIDATE">Candidat</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-name-fr">Libellé (FR)</Label>
          <Input
            id="plan-name-fr"
            value={nameFr}
            disabled={readOnly || pending}
            onChange={(e) => setNameFr(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-name-en">Libellé (EN)</Label>
          <Input
            id="plan-name-en"
            value={nameEn}
            disabled={readOnly || pending}
            onChange={(e) => setNameEn(e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="plan-desc">Description (FR)</Label>
          <Textarea
            id="plan-desc"
            value={descriptionFr}
            disabled={readOnly || pending}
            onChange={(e) => setDescriptionFr(e.target.value)}
            rows={3}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-price">Prix (XAF, multiple de 5)</Label>
          <Input
            id="plan-price"
            type="number"
            step={5}
            min={0}
            value={priceAmount}
            disabled={readOnly || pending}
            onChange={(e) => setPriceAmount(e.target.value)}
            className="font-mono tabular-nums"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-interval">Période</Label>
          <select
            id="plan-interval"
            className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            value={interval}
            disabled={readOnly || pending}
            onChange={(e) => setInterval(e.target.value as PlanEditInitial["interval"])}
          >
            {PLAN_INTERVALS.map((item) => (
              <option key={item} value={item}>
                {item === "NONE"
                  ? "Sans période"
                  : item === "MONTH"
                    ? "Mensuel"
                    : item === "YEAR"
                      ? "Annuel"
                      : "Paiement unique"}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-order">Ordre d&apos;affichage</Label>
          <Input
            id="plan-order"
            type="number"
            min={0}
            value={sortOrder}
            disabled={readOnly || pending}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3 pt-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={isActive}
              disabled={readOnly || pending}
              onCheckedChange={setIsActive}
            />
            Actif
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={isDefaultFree}
              disabled={readOnly || pending}
              onCheckedChange={setIsDefaultFree}
            />
            Plan gratuit par défaut (audience)
          </label>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold">Quotas et fonctionnalités</h2>
        <div className="border-outline-variant overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-surface-container-low text-on-surface-variant">
              <tr>
                <th className="px-3 py-2 font-medium">Clé</th>
                <th className="px-3 py-2 font-medium">Valeur</th>
              </tr>
            </thead>
            <tbody>
              {quotas.map((q) => (
                <tr key={q.key} className="border-outline-variant border-t">
                  <td className="px-3 py-2">
                    <div className="text-on-surface font-medium">
                      {QUOTA_KEY_LABELS_FR[q.key] ?? q.key}
                    </div>
                    <div className="text-on-surface-variant font-mono text-xs">{q.key}</div>
                  </td>
                  <td className="px-3 py-2">
                    {q.isBoolean ? (
                      <select
                        className="border-input flex h-9 w-40 rounded-md border bg-transparent px-3 text-sm"
                        value={q.value > 0 ? "1" : "0"}
                        disabled={readOnly || pending}
                        onChange={(e) => setQuotaValue(q.key, Number(e.target.value))}
                      >
                        <option value="0">Non inclus</option>
                        <option value="1">Inclus</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          className="w-28 font-mono tabular-nums"
                          value={q.value}
                          disabled={readOnly || pending}
                          onChange={(e) => {
                            const n = Number.parseInt(e.target.value, 10);
                            setQuotaValue(q.key, Number.isNaN(n) ? 0 : n);
                          }}
                        />
                        <span className="text-on-surface-variant text-xs">−1 = illimité</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canEdit ? (
        <div className="border-outline-variant space-y-3 border-t pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-note">Note de révision (optionnel)</Label>
            <Input
              id="plan-note"
              value={note}
              disabled={pending}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. Ajustement quota vues Découverte"
            />
          </div>
          {error ? <p className="text-error text-sm">{error}</p> : null}
          {message ? <p className="text-tertiary text-sm">{message}</p> : null}
          <Button type="button" disabled={pending} onClick={submit}>
            {pending
              ? "Enregistrement…"
              : mode === "edit"
                ? "Enregistrer le plan"
                : "Créer le plan"}
          </Button>
        </div>
      ) : (
        <p className="text-on-surface-variant text-sm">
          Consultation seule — la modification des tarifs est réservée au super-administrateur.
        </p>
      )}
    </div>
  );
}
