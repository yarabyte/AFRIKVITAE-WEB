"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  publishOfferAction,
  rejectOfferAction,
  suspendOfferAction,
} from "@/app/admin/offres/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type OfferActionsPanelProps = {
  offerId: string;
  status: string;
};

export function OfferActionsPanel({ offerId, status }: OfferActionsPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const canPublish = status === "PENDING_REVIEW" || status === "SUSPENDED";
  const canReject = status === "PENDING_REVIEW";
  const canSuspend = status === "PUBLISHED";

  if (!canPublish && !canReject && !canSuspend) {
    return (
      <div className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Actions</h2>
        <p className="text-on-surface-variant mt-2 text-sm">
          Aucune action disponible pour le statut {status}.
        </p>
      </div>
    );
  }

  return (
    <div className="border-outline-variant bg-surface-container-lowest space-y-4 rounded-lg border p-4">
      <h2 className="font-heading text-lg font-semibold">Actions</h2>
      <div className="space-y-1.5">
        <Label htmlFor="offer-reason">Motif</Label>
        <Input
          id="offer-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motif obligatoire"
          disabled={pending}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {canPublish ? (
          <Button
            type="button"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => publishOfferAction(offerId, reason), "Offre publiée.")}
          >
            Publier
          </Button>
        ) : null}
        {canReject ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() =>
              run(() => rejectOfferAction(offerId, reason), "Offre renvoyée en brouillon.")
            }
          >
            Rejeter
          </Button>
        ) : null}
        {canSuspend ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => suspendOfferAction(offerId, reason), "Offre suspendue.")}
          >
            Suspendre
          </Button>
        ) : null}
      </div>
      {message ? <p className="text-tertiary text-sm">{message}</p> : null}
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </div>
  );
}
