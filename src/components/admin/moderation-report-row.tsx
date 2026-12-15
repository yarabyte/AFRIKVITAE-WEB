"use client";

import { Flag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { dismissReportAction, resolveReportAction } from "@/app/admin/moderation/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  reporterEmail: string;
  createdAt: string;
};

const TARGET_LABELS: Record<string, string> = {
  CANDIDATE: "Candidat",
  ORGANIZATION: "Organisation",
  OFFER: "Offre",
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Ouvert",
  IN_REVIEW: "En cours",
  RESOLVED: "Résolu",
  DISMISSED: "Classé",
};

function targetHref(type: string, id: string): string | null {
  switch (type) {
    case "CANDIDATE":
      return `/admin/candidats/${id}`;
    case "ORGANIZATION":
      return `/admin/organisations/${id}`;
    case "OFFER":
      return `/admin/offres/${id}`;
    default:
      return null;
  }
}

function statusVariant(status: string) {
  switch (status) {
    case "RESOLVED":
      return "available" as const;
    case "DISMISSED":
      return "outline" as const;
    case "IN_REVIEW":
      return "reviewing" as const;
    default:
      return "pending" as const;
  }
}

export function ModerationReportRow(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const href = targetHref(props.targetType, props.targetId);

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
            className="bg-error/10 text-error inline-flex size-10 shrink-0 items-center justify-center rounded-full"
            aria-hidden
          >
            <Flag className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{TARGET_LABELS[props.targetType] ?? props.targetType}</Badge>
              <Badge variant={statusVariant(props.status)}>
                {STATUS_LABELS[props.status] ?? props.status}
              </Badge>
            </div>
            <p className="text-on-surface mt-1.5 text-sm font-medium">{props.reason}</p>
            <p className="text-on-surface-variant mt-1 text-sm">
              Signalé par {props.reporterEmail} ·{" "}
              <span className="font-mono tabular-nums">
                {new Date(props.createdAt).toLocaleString("fr-FR", {
                  timeZone: "Africa/Douala",
                })}
              </span>
            </p>
            {props.details ? (
              <p className="bg-surface-container-low text-on-surface mt-2 rounded-md px-2.5 py-1.5 text-sm">
                {props.details}
              </p>
            ) : null}
            {href ? (
              <Link
                href={href}
                className="text-primary mt-2 inline-block text-sm font-medium hover:underline"
              >
                Voir la cible
              </Link>
            ) : (
              <p className="text-on-surface-variant mt-2 font-mono text-xs">{props.targetId}</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low/70 flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`report-reason-${props.id}`} className="text-on-surface-variant text-xs">
            Motif de décision
          </Label>
          <Input
            id={`report-reason-${props.id}`}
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
            variant="outline"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => dismissReportAction(props.id, reason))}
          >
            Classer sans suite
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => resolveReportAction(props.id, reason))}
          >
            Résoudre
          </Button>
        </div>
      </div>
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </li>
  );
}
