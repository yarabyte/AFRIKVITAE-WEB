import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Eye,
  Flag,
  Handshake,
  Percent,
  Search,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { formatXAF } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminStatsResponse } from "@/schemas/admin-stats";

type Accent = "primary" | "secondary" | "tertiary" | "neutral" | "alert";

type Tile = {
  key: string;
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  accent: Accent;
  highlight?: boolean;
};

type Section = {
  key: string;
  title: string;
  description: string;
  tiles: Tile[];
};

const ACCENT_STYLES: Record<Accent, { iconWrap: string; icon: string; ring: string }> = {
  primary: {
    iconWrap: "bg-primary/10",
    icon: "text-primary",
    ring: "border-primary/15",
  },
  secondary: {
    iconWrap: "bg-secondary-container/40",
    icon: "text-secondary",
    ring: "border-secondary/20",
  },
  tertiary: {
    iconWrap: "bg-tertiary/10",
    icon: "text-tertiary",
    ring: "border-tertiary/15",
  },
  neutral: {
    iconWrap: "bg-surface-container-high",
    icon: "text-on-surface-variant",
    ring: "border-outline-variant/60",
  },
  alert: {
    iconWrap: "bg-error/10",
    icon: "text-error",
    ring: "border-error/25",
  },
};

function formatPercent(value: number | null): string {
  if (value === null) return "—";
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}

function formatNumber(value: number): string {
  return value.toLocaleString("fr-FR");
}

function KpiCard({ tile }: { tile: Tile }) {
  const styles = ACCENT_STYLES[tile.accent];
  const Icon = tile.icon;

  return (
    <Card
      className={cn(
        "hover:bg-surface-container-low gap-0 border py-0 shadow-none transition-colors duration-150",
        styles.ring,
        tile.highlight && "bg-error/[0.03]",
      )}
    >
      <CardContent className="flex flex-col gap-3 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-on-surface-variant text-sm leading-snug font-medium">{tile.label}</p>
          <span
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
              styles.iconWrap,
            )}
            aria-hidden
          >
            <Icon className={cn("size-4", styles.icon)} strokeWidth={1.75} />
          </span>
        </div>
        <div>
          <p className="text-on-surface font-mono text-2xl font-semibold tracking-tight tabular-nums">
            {tile.value}
          </p>
          {tile.hint ? (
            <p className="text-on-surface-variant mt-1.5 line-clamp-2 text-xs leading-relaxed">
              {tile.hint}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardKpiGrid({ stats }: { stats: AdminStatsResponse }) {
  const { tiles, canViewRevenue } = stats;

  const planSummary =
    tiles.activeSubscriptionsByPlan.length === 0
      ? "Aucun abonnement actif"
      : tiles.activeSubscriptionsByPlan
          .map((p) => `${p.planNameFr} (${formatNumber(p.count)})`)
          .join(" · ");

  const acquisition: Tile[] = [
    {
      key: "candidateSignups",
      label: "Inscriptions candidats",
      value: formatNumber(tiles.candidateSignups),
      hint: "Sur la période",
      icon: UserPlus,
      accent: "primary",
    },
    {
      key: "recruiterSignups",
      label: "Recruteurs inscrits",
      value: formatNumber(tiles.recruiterSignups),
      hint: "Sur la période",
      icon: Building2,
      accent: "primary",
    },
    {
      key: "completeness80",
      label: "Profils ≥ 80 %",
      value: formatNumber(tiles.profilesCompleteness80),
      icon: Sparkles,
      accent: "tertiary",
    },
    {
      key: "completeness100",
      label: "Profils à 100 %",
      value: formatNumber(tiles.profilesCompleteness100),
      icon: BadgeCheck,
      accent: "tertiary",
    },
    {
      key: "activeProfiles",
      label: "Profils actifs",
      value: formatNumber(tiles.activeProfiles),
      hint: "Visibles en recherche",
      icon: Users,
      accent: "neutral",
    },
    {
      key: "verifiedOrgs",
      label: "Organisations vérifiées",
      value: formatNumber(tiles.verifiedOrganizations),
      icon: BadgeCheck,
      accent: "tertiary",
    },
  ];

  const business: Tile[] = [
    {
      key: "subscriptions",
      label: "Abonnements actifs",
      value: formatNumber(tiles.activeSubscriptionsByPlan.reduce((sum, p) => sum + p.count, 0)),
      hint: planSummary,
      icon: TrendingUp,
      accent: "secondary",
    },
    {
      key: "conversionRecruiter",
      label: "Conversion recruteurs",
      value: formatPercent(tiles.conversionRecruiterPercent),
      hint: "Gratuit → payant",
      icon: Percent,
      accent: "secondary",
    },
    {
      key: "conversionCandidate",
      label: "Conversion candidats",
      value: formatPercent(tiles.conversionCandidatePercent),
      hint: "Gratuit → Talent Premium",
      icon: Percent,
      accent: "secondary",
    },
  ];

  if (canViewRevenue && tiles.revenue) {
    business.unshift(
      {
        key: "revenueTotal",
        label: "Revenu de la période",
        value: formatXAF(tiles.revenue.total),
        hint: "Paiements réussis",
        icon: Wallet,
        accent: "secondary",
      },
      {
        key: "revenueRecruiters",
        label: "Revenu recruteurs",
        value: formatXAF(tiles.revenue.recruiters),
        icon: Building2,
        accent: "primary",
      },
      {
        key: "revenueCandidates",
        label: "Revenu candidats",
        value: formatXAF(tiles.revenue.candidates),
        icon: Users,
        accent: "primary",
      },
      {
        key: "revenuePublications",
        label: "Revenu publications",
        value: formatXAF(tiles.revenue.publications),
        icon: Briefcase,
        accent: "neutral",
      },
    );
  }

  const engagement: Tile[] = [
    {
      key: "searches",
      label: "Apparitions recherche",
      value: formatNumber(tiles.searches),
      hint: "Dans les résultats recruteurs",
      icon: Search,
      accent: "primary",
    },
    {
      key: "profileViews",
      label: "Fiches consultées",
      value: formatNumber(tiles.profileViews),
      icon: Eye,
      accent: "primary",
    },
    {
      key: "contacts",
      label: "Contacts initiés",
      value: formatNumber(tiles.contactsInitiated),
      hint: `Acceptation ${formatPercent(tiles.contactAcceptancePercent)}`,
      icon: Handshake,
      accent: "tertiary",
    },
    {
      key: "offers",
      label: "Offres publiées",
      value: formatNumber(tiles.offersPublished),
      hint:
        tiles.applicationsPerOffer === null
          ? undefined
          : `${tiles.applicationsPerOffer.toLocaleString("fr-FR")} candidatures / offre`,
      icon: Briefcase,
      accent: "neutral",
    },
  ];

  const attention: Tile[] = [
    {
      key: "reports",
      label: "Signalements ouverts",
      value: formatNumber(tiles.openReports),
      hint: tiles.openReports > 0 ? "À traiter dans la modération" : "Aucun signalement en attente",
      icon: Flag,
      accent: tiles.openReports > 0 ? "alert" : "neutral",
      highlight: tiles.openReports > 0,
    },
  ];

  const sections: Section[] = [
    {
      key: "acquisition",
      title: "Acquisition & profils",
      description: "Inscriptions et qualité des profils sur la période.",
      tiles: acquisition,
    },
    {
      key: "business",
      title: "Abonnements & revenus",
      description: canViewRevenue
        ? "Conversions et paiements réussis."
        : "Conversions et abonnements actifs.",
      tiles: business,
    },
    {
      key: "engagement",
      title: "Activité plateforme",
      description: "Recherche, consultations, contacts et offres.",
      tiles: engagement,
    },
    {
      key: "attention",
      title: "À surveiller",
      description: "Éléments qui demandent une action.",
      tiles: attention,
    },
  ];

  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <section key={section.key} className="space-y-3">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 className="font-heading text-on-surface text-sm font-semibold tracking-wide uppercase">
              {section.title}
            </h2>
            <p className="text-on-surface-variant text-xs">{section.description}</p>
          </div>
          <div
            className={cn(
              "grid gap-3",
              section.tiles.length === 1
                ? "sm:grid-cols-2 xl:grid-cols-4"
                : "sm:grid-cols-2 xl:grid-cols-4",
            )}
          >
            {section.tiles.map((tile) => (
              <KpiCard key={tile.key} tile={tile} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
