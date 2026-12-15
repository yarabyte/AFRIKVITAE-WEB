"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function CandidateCvButton({ candidateId }: { candidateId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/candidates/${candidateId}/cv`, {
        credentials: "include",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? "CV indisponible.");
      }
      const data = (await res.json()) as { downloadUrl: string };
      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError(e instanceof Error ? e.message : "CV indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" size="sm" disabled={pending} onClick={onClick}>
        {pending ? "Ouverture…" : "Télécharger le CV"}
      </Button>
      {error ? <p className="text-error text-xs">{error}</p> : null}
    </div>
  );
}
