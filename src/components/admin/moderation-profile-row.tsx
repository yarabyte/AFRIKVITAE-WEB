"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  approveProfileAction,
  rejectProfileAction,
  requestCorrectionAction,
} from "@/app/admin/moderation/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PROFILE_REJECTION_PRESETS } from "@/schemas/admin-moderation";

type Props = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string | null;
  email: string;
  domainLabel: string | null;
  completeness: number;
  moderationNote: string | null;
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

export function ModerationProfileRow(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const clamped = Math.max(0, Math.min(100, props.completeness));
  const barTone = clamped >= 80 ? "bg-tertiary" : clamped >= 50 ? "bg-secondary" : "bg-outline";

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
            {initials(props.firstName, props.lastName)}
          </span>
          <div className="min-w-0">
            <Link
              href={`/admin/candidats/${props.id}`}
              className="text-on-surface hover:text-primary font-medium"
            >
              {props.firstName} {props.lastName}
            </Link>
            <p className="text-on-surface-variant mt-0.5 truncate text-sm">
              {props.headline ?? "Sans titre"} · {props.email}
              {props.domainLabel ? ` · ${props.domainLabel}` : ""}
            </p>
            <div className="mt-2 max-w-[160px]">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="text-on-surface-variant text-xs">Complétude</span>
                <span className="text-on-surface font-mono text-xs font-semibold tabular-nums">
                  {clamped}&nbsp;%
                </span>
              </div>
              <div className="bg-surface-container-high h-1.5 overflow-hidden rounded-full">
                <div
                  className={cn("h-full rounded-full", barTone)}
                  style={{ width: `${clamped}%` }}
                />
              </div>
            </div>
            {props.moderationNote ? (
              <p className="bg-surface-container-low text-on-surface-variant mt-2 rounded-md px-2.5 py-1.5 text-xs">
                Note : {props.moderationNote}
              </p>
            ) : null}
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() => run(() => approveProfileAction(props.id))}
        >
          Approuver
        </Button>
      </div>

      <div className="bg-surface-container-low/70 flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`reason-${props.id}`} className="text-on-surface-variant text-xs">
            Motif (rejet / correction)
          </Label>
          <Input
            id={`reason-${props.id}`}
            list={`presets-${props.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={pending}
            placeholder="Choisir un motif ou saisir un texte"
            className="bg-surface-container-lowest"
          />
          <datalist id={`presets-${props.id}`}>
            {PROFILE_REJECTION_PRESETS.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => requestCorrectionAction(props.id, reason))}
          >
            Demander une correction
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => rejectProfileAction(props.id, reason))}
          >
            Rejeter
          </Button>
        </div>
      </div>
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </li>
  );
}
