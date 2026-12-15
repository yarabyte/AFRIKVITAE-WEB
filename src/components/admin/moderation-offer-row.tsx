"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  approveOfferModerationAction,
  rejectOfferModerationAction,
} from "@/app/admin/moderation/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  title: string;
  organizationId: string;
  organizationName: string;
  orgVerified: boolean;
  domainLabel: string | null;
  createdAt: string;
};

function initials(title: string): string {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

export function ModerationOfferRow(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message ?? "Échec.");
        return;
      }
      setReason("");
      router.refresh();
    });
  }

  return (
    <li className={cn("space-y-4 px-4 py-4 sm:px-5", pending && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="bg-primary/10 font-heading text-primary inline-flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
            aria-hidden
          >
            {initials(props.title)}
          </span>
          <div className="min-w-0">
            <Link
              href={`/admin/offres/${props.id}`}
              className="text-on-surface hover:text-primary font-medium"
            >
              {props.title}
            </Link>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              <Link
                href={`/admin/organisations/${props.organizationId}`}
                className="hover:text-primary hover:underline"
              >
                {props.organizationName}
              </Link>
              {props.domainLabel ? ` · ${props.domainLabel}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant={props.orgVerified ? "verified" : "pending"}>
                {props.orgVerified ? "Org vérifiée" : "Org non vérifiée"}
              </Badge>
              <span className="text-on-surface-variant font-mono text-xs tabular-nums">
                {new Date(props.createdAt).toLocaleDateString("fr-FR", {
                  timeZone: "Africa/Douala",
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low/70 flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`offer-reason-${props.id}`} className="text-on-surface-variant text-xs">
            Motif
          </Label>
          <Input
            id={`offer-reason-${props.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={pending}
            placeholder="Motif obligatoire"
            className="bg-surface-container-lowest"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => approveOfferModerationAction(props.id, reason))}
          >
            Approuver
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => rejectOfferModerationAction(props.id, reason))}
          >
            Rejeter
          </Button>
        </div>
      </div>
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </li>
  );
}
