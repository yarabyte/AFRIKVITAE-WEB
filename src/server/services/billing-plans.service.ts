import { formatXAF } from "@/lib/format";
import { DISCLAIMER_FR } from "@/schemas/billing";
import { prisma } from "@/server/db";

function intervalLabelFr(interval: string): string {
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
    case "APPLY_TO_OFFERS":
      return value > 0 ? "Candidature aux offres" : null;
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

export async function listPlans(audience?: "CANDIDATE" | "RECRUITER") {
  const plans = await prisma.plan.findMany({
    where: {
      isActive: true,
      ...(audience ? { audience } : {}),
      // Masquer les plans gratuits par défaut sur l'écran d'abonnement payant ? On les garde.
    },
    include: { quotas: true },
    orderBy: [{ audience: "asc" }, { sortOrder: "asc" }, { priceAmount: "asc" }],
  });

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
      };
    }),
  };
}
