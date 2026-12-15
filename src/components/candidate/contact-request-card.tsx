"use client";

import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  acceptContactAction,
  blockContactAction,
  ignoreContactAction,
  reportOrganizationAction,
} from "@/app/(candidate)/espace-candidat/messages/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { candidateContactRequestItemSchema } from "@/schemas/messaging";
import type { z } from "zod";

type ContactRequest = z.infer<typeof candidateContactRequestItemSchema>;

type ContactRequestCardProps = {
  request: ContactRequest;
};

export function ContactRequestCard({ request }: ContactRequestCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(
    action: () => Promise<{ ok: boolean; message?: string; conversationId?: string | null }>,
  ) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message ?? "Échec.");
        return;
      }
      if (result.conversationId) {
        router.push(`/espace-candidat/messages?c=${result.conversationId}`);
        router.refresh();
        return;
      }
      router.refresh();
    });
  }

  const orgLine = [request.organizationName, request.organizationCityNameFr]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="border-primary bg-surface-container-lowest flex flex-col gap-3 rounded-lg border-2 p-4 shadow-sm">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {request.confidentialBadgeFr ? (
            <Badge variant="premium" className="mb-1">
              {request.confidentialBadgeFr}
            </Badge>
          ) : null}
          <h3 className="font-heading text-on-surface text-base font-semibold">{orgLine}</h3>
          {request.offerTitle ? (
            <p className="text-on-surface-variant text-sm">Poste : {request.offerTitle}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="text-on-surface-variant text-xs">{request.relativeTimeFr}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={pending}
                aria-label="Autres actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={pending}
                onClick={() => run(() => blockContactAction(request.id))}
              >
                Bloquer cette organisation
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={pending}
                onClick={() => run(() => reportOrganizationAction(request.organizationId))}
              >
                Signaler
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <p className="text-on-surface-variant text-sm text-pretty">« {request.message} »</p>
      <footer className="border-outline-variant flex items-center justify-between gap-2 border-t pt-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() => run(() => ignoreContactAction(request.id))}
        >
          Ignorer
        </Button>
        <Button
          type="button"
          size="sm"
          className="flex-1"
          disabled={pending}
          onClick={() => run(() => acceptContactAction(request.id))}
        >
          Accepter l&apos;échange
        </Button>
      </footer>
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </article>
  );
}
