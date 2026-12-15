"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";

import { EmptyState } from "@/components/afrikvitae/empty-state";
import { QuotaBanner } from "@/components/afrikvitae/quota-banner";
import { OfferManageCard } from "@/components/recruiter/offer-manage-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RecruiterOffersListResponse } from "@/schemas/offer";
import type { EntitlementsResponse } from "@/schemas/recruiter";

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "Toutes" },
  { value: "PUBLISHED", label: "Actives" },
  { value: "DRAFT", label: "Brouillons" },
  { value: "PENDING_REVIEW", label: "En validation" },
  { value: "SUSPENDED", label: "Suspendues" },
  { value: "CLOSED", label: "Clôturées" },
  { value: "EXPIRED", label: "Expirées" },
];

export type RecruiterOffersPanelProps = {
  data: RecruiterOffersListResponse;
  entitlements: EntitlementsResponse;
  statusFilter?: string;
};

export function RecruiterOffersPanel({
  data,
  entitlements,
  statusFilter = "",
}: RecruiterOffersPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const postsQuota = entitlements.quotas.JOB_POSTS_ACTIVE_MAX;
  const showQuota =
    postsQuota !== undefined && postsQuota.limit >= 0 && postsQuota.remaining !== null;
  const quotaExhausted =
    postsQuota !== undefined && postsQuota.limit >= 0 && postsQuota.used >= postsQuota.limit;

  function setStatus(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("cursor");
    if (value) params.set("status", value);
    else params.delete("status");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">
            Espace Recruteur
          </p>
          <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
            Mes offres publiées
          </h1>
        </div>
        <Button asChild size="icon" variant="secondary" aria-label="Publier une nouvelle offre">
          <Link href="/espace-recruteur/offres/nouvelle">
            <Plus className="size-5" aria-hidden />
          </Link>
        </Button>
      </header>

      {showQuota && postsQuota ? (
        <QuotaBanner
          planLabel={entitlements.planName}
          used={postsQuota.used}
          limit={postsQuota.limit}
          unitLabel="offres actives"
          ctaHref="/tarifs"
          ctaLabel={quotaExhausted ? "Publier une offre" : "Premium"}
        />
      ) : null}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.value;
          return (
            <button
              key={filter.value || "all"}
              type="button"
              onClick={() => setStatus(filter.value)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-100",
                active
                  ? "bg-primary text-on-primary"
                  : "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container border",
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {data.items.length === 0 ? (
        <EmptyState
          title="Aucune offre pour le moment"
          description="Publiez une offre pour recevoir des candidatures ciblées, ou lancez une recherche confidentielle."
          action={
            <Button asChild>
              <Link href="/espace-recruteur/offres/nouvelle">Créer une offre</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {data.items.map((offer) => (
            <li key={offer.id}>
              <OfferManageCard offer={offer} />
            </li>
          ))}
        </ul>
      )}

      {data.nextCursor ? (
        <div className="flex justify-center pt-2">
          <Button asChild variant="secondary">
            <Link href={loadMoreHref(pathname, searchParams, data.nextCursor)}>Afficher plus</Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function loadMoreHref(pathname: string, searchParams: URLSearchParams, cursor: string): string {
  const params = new URLSearchParams(searchParams.toString());
  params.set("cursor", cursor);
  return `${pathname}?${params.toString()}`;
}
