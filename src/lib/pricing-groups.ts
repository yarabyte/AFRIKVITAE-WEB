import type {
  LandingPricingGroup,
  LandingPricingPlan,
} from "@/components/afrikvitae/landing-pricing-tabs";

export type PlanLike = {
  code: string;
  audience: "CANDIDATE" | "RECRUITER";
  nameFr: string;
  descriptionFr: string | null;
  priceAmount: number;
  interval: string;
  benefitsFr: string[];
  isDefaultFree: boolean;
  sortOrder: number;
};

/** Plans candidats mensuels pour lesquels on affiche « 1er mois offert ». */
const FIRST_MONTH_FREE_CODES = new Set(["TALENT_PREMIUM_MONTHLY"]);

function toLandingPlan(plan: PlanLike): LandingPricingPlan {
  return {
    code: plan.code,
    nameFr: plan.nameFr,
    descriptionFr: plan.descriptionFr,
    priceAmount: plan.priceAmount,
    interval: plan.interval,
    benefitsFr: plan.benefitsFr,
    isDefaultFree: plan.isDefaultFree,
    firstMonthFree: FIRST_MONTH_FREE_CODES.has(plan.code),
  };
}

/** Regroupe les abonnements (hors ONE_TIME) par audience puis Gratuit / Mensuel / Annuel. */
export function groupPlansForLanding(plans: PlanLike[]): LandingPricingGroup[] {
  const subscriptionPlans = plans.filter((plan) => plan.interval !== "ONE_TIME");

  return (["CANDIDATE", "RECRUITER"] as const)
    .map((audience) => {
      const items = subscriptionPlans
        .filter((plan) => plan.audience === audience)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.priceAmount - b.priceAmount);

      return {
        audience,
        free: items
          .filter(
            (plan) => plan.isDefaultFree || plan.interval === "NONE" || plan.priceAmount === 0,
          )
          .map(toLandingPlan),
        month: items.filter((plan) => plan.interval === "MONTH").map(toLandingPlan),
        year: items.filter((plan) => plan.interval === "YEAR").map(toLandingPlan),
      };
    })
    .filter((group) => group.free.length + group.month.length + group.year.length > 0);
}
