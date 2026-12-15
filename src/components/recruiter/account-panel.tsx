"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Building2, Download, Settings } from "lucide-react";
import { toast } from "sonner";

import {
  cancelSubscriptionAction,
  downloadInvoiceAction,
} from "@/app/(recruiter)/espace-recruteur/compte/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { talentDisplayName } from "@/lib/talent-display";
import { cn } from "@/lib/utils";
import type { PaymentHistoryItem, PaymentsList, SubscriptionResponse } from "@/schemas/billing";
import type { OrganizationResponse } from "@/schemas/recruiter";
import type { TalentCard } from "@/schemas/talent";

type Organization = OrganizationResponse;

type TeamMember = {
  userId: string;
  email: string;
  name: string;
  role: "OWNER" | "MEMBER";
  createdAt: string;
};

type ViewedItem = TalentCard & {
  viewedAt: string;
  viewLevel: "LIMITED" | "FULL";
};

export type RecruiterAccountPanelProps = {
  organization: Organization;
  subscription: SubscriptionResponse;
  payments: PaymentsList;
  team: TeamMember[];
  viewed: ViewedItem[];
  canManageTeam: boolean;
};

function verificationBadge(status: Organization["verificationStatus"]) {
  switch (status) {
    case "VERIFIED":
      return { label: "Vérifié", variant: "verified" as const };
    case "PENDING":
      return { label: "En cours de vérification", variant: "pending" as const };
    case "REJECTED":
      return { label: "Non vérifié", variant: "rejected" as const };
  }
}

function intervalSuffix(interval: SubscriptionResponse["interval"]): string {
  switch (interval) {
    case "MONTH":
      return " / mois";
    case "YEAR":
      return " / an";
    case "ONE_TIME":
      return "";
    default:
      return "";
  }
}

function orgMeta(org: Organization): string {
  return [org.sectorDomainNameFr, org.cityNameFr].filter(Boolean).join(" · ");
}

function priceLine(subscription: SubscriptionResponse): string {
  if (subscription.priceAmount <= 0) return "Gratuit";
  return `${subscription.priceFormatted}${intervalSuffix(subscription.interval)}`;
}

export function RecruiterAccountPanel({
  organization,
  subscription,
  payments,
  team,
  viewed,
  canManageTeam,
}: RecruiterAccountPanelProps) {
  const [pending, startTransition] = useTransition();
  const verified = verificationBadge(organization.verificationStatus);
  const canCancel =
    Boolean(subscription.id) &&
    subscription.status === "ACTIVE" &&
    !subscription.cancelAtPeriodEnd &&
    subscription.priceAmount > 0;

  function onCancel() {
    const confirmed = window.confirm(
      "Confirmer la résiliation ? L'abonnement restera actif jusqu'à la fin de la période en cours.",
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await cancelSubscriptionAction();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  function onDownloadInvoice(invoiceId: string) {
    startTransition(async () => {
      const result = await downloadInvoiceAction(invoiceId);
      if (result.ok && result.downloadUrl) {
        window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
        return;
      }
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">
            Espace Recruteur
          </p>
          <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
            Compte & Facturation
          </h1>
        </div>
        <Button asChild size="icon" variant="secondary" aria-label="Paramètres">
          <Link href="#parametres">
            <Settings className="size-5" aria-hidden />
          </Link>
        </Button>
      </header>

      <article className="border-outline-variant bg-surface-container-lowest flex items-center gap-3 rounded-lg border p-4 shadow-sm">
        <div className="bg-primary text-on-primary flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
          {organization.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={organization.logoUrl} alt="" className="size-12 object-cover" />
          ) : (
            <Building2 className="size-6" aria-hidden />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-on-surface truncate text-base font-semibold">
            {organization.name}
          </h2>
          <p className="text-on-surface-variant text-sm">{orgMeta(organization) || "—"}</p>
        </div>
        <Badge variant={verified.variant} className="shrink-0">
          {verified.label}
        </Badge>
      </article>

      <section className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-on-surface-variant text-sm font-medium">Abonnement actif</span>
          <Badge variant="notice">{subscription.planNameFr}</Badge>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-primary font-mono text-sm font-semibold tabular-nums">
            {priceLine(subscription)}
          </span>
          {subscription.renewalLabelFr ? (
            <span className="text-on-surface-variant text-sm">{subscription.renewalLabelFr}</span>
          ) : null}
        </div>
        <p className="text-on-surface-variant text-xs">{subscription.disclaimerFr}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="secondary" className="w-full sm:flex-1">
            <Link href="/tarifs">Changer de formule</Link>
          </Button>
          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              className="w-full sm:flex-1"
              disabled={pending}
              onClick={onCancel}
            >
              Résilier
            </Button>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-heading text-on-surface text-base font-semibold">
          Historique des paiements
        </h3>
        {payments.items.length === 0 ? (
          <p className="border-outline-variant bg-surface-container-lowest text-on-surface-variant rounded-lg border border-dashed px-4 py-6 text-center text-sm">
            Aucun paiement pour le moment.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {payments.items.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                pending={pending}
                onDownload={onDownloadInvoice}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-on-surface text-base font-semibold">
            Profils consultés
          </h3>
          {viewed.length > 0 ? (
            <span className="text-on-surface-variant text-xs tabular-nums">
              {viewed.length} récent{viewed.length > 1 ? "s" : ""}
            </span>
          ) : null}
        </div>
        {viewed.length === 0 ? (
          <p className="border-outline-variant bg-surface-container-lowest text-on-surface-variant rounded-lg border border-dashed px-4 py-6 text-center text-sm">
            Aucune fiche consultée pour le moment.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {viewed.slice(0, 5).map((item) => (
              <li key={`${item.id}-${item.viewedAt}`}>
                <Link
                  href={`/espace-recruteur/talents/${item.id}`}
                  className="border-outline-variant bg-surface-container-lowest hover:border-primary flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-on-surface truncate text-sm font-semibold">
                      {talentDisplayName(item)}
                    </p>
                    <p className="text-on-surface-variant truncate text-xs">
                      {[item.headline, item.location.cityNameFr].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Badge variant={item.viewLevel === "FULL" ? "verified" : "pending"}>
                    {item.viewLevel === "FULL" ? "Complet" : "Limité"}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-on-surface text-base font-semibold">Équipe</h3>
          {canManageTeam ? (
            <Button asChild size="sm" variant="link" className="h-auto px-0">
              <Link href="/tarifs">Inviter (Pro)</Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="link" className="h-auto px-0">
              <Link href="/tarifs">Passer Pro pour inviter</Link>
            </Button>
          )}
        </div>
        <ul className="flex flex-col gap-2">
          {team.map((member) => (
            <li
              key={member.userId}
              className="border-outline-variant bg-surface-container-lowest flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-on-surface truncate text-sm font-semibold">{member.name}</p>
                <p className="text-on-surface-variant truncate text-xs">{member.email}</p>
              </div>
              <Badge variant={member.role === "OWNER" ? "reviewing" : "pending"}>
                {member.role === "OWNER" ? "Propriétaire" : "Membre"}
              </Badge>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="parametres"
        className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-lg border p-4"
      >
        <h3 className="font-heading text-on-surface text-base font-semibold">
          Paramètres de l&apos;organisation
        </h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-on-surface-variant">Site web</dt>
            <dd className="text-on-surface font-medium">
              {organization.website ? (
                <a
                  href={organization.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  {organization.website}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-on-surface-variant">Pays</dt>
            <dd className="text-on-surface font-medium">{organization.countryNameFr ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-on-surface-variant">Description</dt>
            <dd className="text-on-surface mt-1 text-pretty">
              {organization.description?.trim() || "Aucune description."}
            </dd>
          </div>
        </dl>
        <p className="text-on-surface-variant text-xs">
          L&apos;édition complète de l&apos;organisation arrive bientôt. Rôle&nbsp;:{" "}
          {organization.memberRole === "OWNER" ? "propriétaire" : "membre"}.
        </p>
      </section>
    </div>
  );
}

function PaymentRow({
  payment,
  pending,
  onDownload,
}: {
  payment: PaymentHistoryItem;
  pending: boolean;
  onDownload: (invoiceId: string) => void;
}) {
  const invoiceLabel = payment.invoiceNumber ? `Facture #${payment.invoiceNumber}` : "Sans facture";

  return (
    <li className="border-outline-variant bg-surface-container-lowest flex items-center justify-between gap-3 rounded-lg border p-4">
      <div className="min-w-0">
        <p className="text-on-surface truncate text-sm font-semibold">
          {payment.labelFr} · {payment.monthLabelFr}
        </p>
        <p className="text-on-surface-variant truncate text-sm">
          {payment.meansFr} · {invoiceLabel}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-on-surface font-mono text-sm font-semibold tabular-nums">
          {payment.amountFormatted}
        </span>
        <span
          className={cn(
            "text-xs font-semibold",
            payment.status === "SUCCEEDED" ? "text-tertiary" : "text-on-surface-variant",
          )}
        >
          {payment.statusBadgeFr}
        </span>
        {payment.invoiceId ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary h-auto px-0"
            disabled={pending}
            onClick={() => {
              const id = payment.invoiceId;
              if (id) onDownload(id);
            }}
          >
            <Download className="size-3.5" aria-hidden />
            PDF
          </Button>
        ) : null}
      </div>
    </li>
  );
}
