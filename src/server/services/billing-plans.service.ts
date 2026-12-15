import { formatXAF } from "@/lib/format";
import { PLAN_CATALOG, type PlanCatalogInterval } from "@/lib/plan-catalog";
import { DISCLAIMER_FR } from "@/schemas/billing";
import { prisma } from "@/server/db";

export type ListedPlan = {
  code: string;
  audience: "CANDIDATE" | "RECRUITER";
  nameFr: string;
  descriptionFr: string;
  priceAmount: number;
  priceFormatted: string;
  interval: PlanCatalogInterval;
  intervalLabelFr: string;
  benefitsFr: string[];
  disclaimerFr: string;
  isDefaultFree: boolean;
  sortOrder: number;
};

function intervalLabelFr(interval: PlanCatalogInterval): string {
  switch (interval) {
    case "MONTH":
      return "par mois";
    case "YEAR":
      return "par an";
    case "ONE_TIME":
      return "paiement unique";
    default:
      return "gratuit";
  }
}

function benefitFromQuota(key: string, value: number): string | null {
  const unlimited = value < 0;
  switch (key) {
    case "PROFILE_VIEWS_PER_MONTH":
      return unlimited
        ? "Fiches talent illimitées"
        : value === 0
          ? null
          : `${value} fiches talent par mois`;
    case "SEARCH_RESULTS_MAX":
      return unlimited
        ? "Résultats de recherche illimités"
        : value > 0
          ? `Jusqu'à ${value} résultats par recherche`
          : null;
    case "ADVANCED_FILTERS":
      return value > 0 ? "Filtres de recherche avancés" : null;
    case "CV_DOWNLOAD":
      return value > 0 ? "Téléchargement de CV (selon consentement)" : null;
    case "MESSAGING":
      return value > 0 ? "Messagerie et sollicitations" : null;
    case "CONTACT_REQUESTS_PER_MONTH":
      return unlimited
        ? "Sollicitations illimitées"
        : value > 0
          ? `${value} sollicitations par mois`
          : null;
    case "FAVORITES_MAX":
      return unlimited ? "Favoris illimités" : value > 0 ? `${value} talents en favoris` : null;
    case "SAVED_SEARCH_ALERTS":
      return value > 0 ? `${value} alertes de recherche sauvegardées` : null;
    case "JOB_POSTS_ACTIVE_MAX":
      return unlimited
        ? "Offres actives illimitées"
        : value > 0
          ? `${value} offre${value > 1 ? "s" : ""} active${value > 1 ? "s" : ""}`
          : null;
    case "TEAM_MEMBERS_MAX":
      return value > 1 ? `Jusqu'à ${value} membres d'équipe` : null;
    case "PRIORITY_SUPPORT":
      return value > 0 ? "Support prioritaire" : null;
    case "BROWSE_OFFERS":
      // Affiché via APPLY_TO_OFFERS=0 (« Lecture… sans candidater ») ou couvert par Premium.
      return null;
    case "APPLY_TO_OFFERS":
      return value > 0 ? "Candidature aux offres" : "Lecture des offres sans pouvoir candidater";
    case "VISIBILITY_STATS":
      return value > 0 ? "Statistiques de visibilité détaillées" : null;
    case "INSTANT_ALERTS":
      return value > 0 ? "Alertes offres compatibles immédiates" : null;
    case "PROFILE_DIAGNOSIS":
      return value > 0 ? "Diagnostic de profil" : null;
    case "EARLY_ACCESS_OFFERS":
      return value > 0 ? "Accès anticipé aux offres premium" : null;
    default:
      return null;
  }
}

function mapCatalogPlans(audience?: "CANDIDATE" | "RECRUITER"): ListedPlan[] {
  return PLAN_CATALOG.filter((p) => (audience ? p.audience === audience : true))
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.priceAmount - b.priceAmount)
    .map((p) => {
      const benefitsFr = p.quotas
        .map((q) => benefitFromQuota(q.key, q.value))
        .filter((b): b is string => Boolean(b));
      return {
        code: p.code,
        audience: p.audience,
        nameFr: p.nameFr,
        descriptionFr: p.descriptionFr,
        priceAmount: p.priceAmount,
        priceFormatted: formatXAF(p.priceAmount),
        interval: p.interval,
        intervalLabelFr: intervalLabelFr(p.interval),
        benefitsFr,
        disclaimerFr: DISCLAIMER_FR,
        isDefaultFree: p.isDefaultFree,
        sortOrder: p.sortOrder,
      };
    });
}

/** Plans depuis le catalogue seed (sans DB) — affichage public de secours. */
export function listPlansFromCatalog(audience?: "CANDIDATE" | "RECRUITER") {
  return { items: mapCatalogPlans(audience) };
}

export async function listPlans(audience?: "CANDIDATE" | "RECRUITER") {
  try {
    const plans = await prisma.plan.findMany({
      where: {
        isActive: true,
        ...(audience ? { audience } : {}),
      },
      include: { quotas: true },
      orderBy: [{ audience: "asc" }, { sortOrder: "asc" }, { priceAmount: "asc" }],
    });

    if (plans.length === 0) {
      return listPlansFromCatalog(audience);
    }

    return {
      items: plans.map((p) => {
        const benefitsFr = p.quotas
          .map((q) => benefitFromQuota(q.key, q.value))
          .filter((b): b is string => Boolean(b));

        return {
          code: p.code,
          audience: p.audience,
          nameFr: p.nameFr,
          descriptionFr: p.descriptionFr,
          priceAmount: p.priceAmount,
          priceFormatted: formatXAF(p.priceAmount),
          interval: p.interval,
          intervalLabelFr: intervalLabelFr(p.interval),
          benefitsFr,
          disclaimerFr: DISCLAIMER_FR,
          isDefaultFree: p.isDefaultFree,
          sortOrder: p.sortOrder,
        } satisfies ListedPlan;
      }),
    };
  } catch {
    return listPlansFromCatalog(audience);
  }
}
