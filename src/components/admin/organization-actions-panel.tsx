"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  grantSubscriptionAction,
  rejectOrganizationAction,
  suspendOrganizationAction,
  verifyOrganizationAction,
} from "@/app/admin/organisations/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserRole } from "@/generated/prisma/client";

type PlanOption = { id: string; code: string; nameFr: string };

type OrganizationActionsPanelProps = {
  organizationId: string;
  verificationStatus: string;
  viewerRole: UserRole | null;
  plans: PlanOption[];
};

export function OrganizationActionsPanel({
  organizationId,
  verificationStatus,
  viewerRole,
  plans,
}: OrganizationActionsPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [extendDays, setExtendDays] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canGift = viewerRole === "ADMIN" || viewerRole === "SUPER_ADMIN";

  function run(action: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message ?? "Échec.");
        return;
      }
      setMessage(success);
      setReason("");
      router.refresh();
    });
  }

  return (
    <div className="border-outline-variant bg-surface-container-lowest space-y-4 rounded-lg border p-4">
      <h2 className="font-heading text-lg font-semibold">Actions</h2>
      <div className="space-y-1.5">
        <Label htmlFor="org-reason">Motif</Label>
        <Input
          id="org-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motif obligatoire"
          disabled={pending}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {verificationStatus !== "VERIFIED" ? (
          <Button
            type="button"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() =>
              run(() => verifyOrganizationAction(organizationId, reason), "Organisation vérifiée.")
            }
          >
            Vérifier
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || reason.trim().length < 3}
          onClick={() =>
            run(() => rejectOrganizationAction(organizationId, reason), "Vérification refusée.")
          }
        >
          Rejeter
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={pending || reason.trim().length < 3}
          onClick={() =>
            run(() => suspendOrganizationAction(organizationId, reason), "Organisation suspendue.")
          }
        >
          Suspendre
        </Button>
      </div>

      {canGift ? (
        <div className="border-outline-variant space-y-3 border-t pt-4">
          <h3 className="text-sm font-medium">Offrir / prolonger un abonnement</h3>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan">Plan</Label>
              <select
                id="plan"
                className="border-input flex h-9 rounded-md border bg-transparent px-3 text-sm"
                value={planId}
                disabled={pending}
                onChange={(e) => setPlanId(e.target.value)}
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFr} ({p.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="extend">Jours (optionnel)</Label>
              <Input
                id="extend"
                className="w-28"
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                placeholder="ex. 30"
                disabled={pending}
              />
            </div>
            <Button
              type="button"
              size="sm"
              disabled={pending || !planId || reason.trim().length < 3}
              onClick={() =>
                run(
                  () =>
                    grantSubscriptionAction(
                      organizationId,
                      planId,
                      reason,
                      extendDays ? Number(extendDays) : undefined,
                    ),
                  "Abonnement mis à jour.",
                )
              }
            >
              Appliquer
            </Button>
          </div>
        </div>
      ) : null}

      {message ? <p className="text-tertiary text-sm">{message}</p> : null}
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </div>
  );
}
