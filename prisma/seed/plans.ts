import type { PlanAudience, PlanInterval, PrismaClient } from "../../src/generated/prisma/client";

type PlanSeed = {
  code: string;
  audience: PlanAudience;
  nameFr: string;
  nameEn: string;
  descriptionFr: string;
  priceAmount: number;
  interval: PlanInterval;
  sortOrder: number;
  isDefaultFree: boolean;
  quotas: Array<{ key: string; value: number }>;
};

const PLANS: PlanSeed[] = [
  {
    code: "RECRUITER_DISCOVERY",
    audience: "RECRUITER",
    nameFr: "Recruteur Découverte",
    nameEn: "Recruiter Discovery",
    descriptionFr: "Découvrir la plateforme avec des vues et résultats limités.",
    priceAmount: 0,
    interval: "NONE",
    sortOrder: 1,
    isDefaultFree: true,
    quotas: [
      { key: "PROFILE_VIEWS_PER_MONTH", value: 5 },
      { key: "SEARCH_RESULTS_MAX", value: 20 },
      { key: "ADVANCED_FILTERS", value: 0 },
      { key: "CV_DOWNLOAD", value: 0 },
      { key: "MESSAGING", value: 0 },
      { key: "CONTACT_REQUESTS_PER_MONTH", value: 0 },
      { key: "FAVORITES_MAX", value: 3 },
      { key: "SAVED_SEARCH_ALERTS", value: 0 },
      { key: "JOB_POSTS_ACTIVE_MAX", value: 1 },
      { key: "TEAM_MEMBERS_MAX", value: 1 },
      { key: "PRIORITY_SUPPORT", value: 0 },
    ],
  },
  {
    code: "RECRUITER_SME",
    audience: "RECRUITER",
    nameFr: "Recruteur PME",
    nameEn: "Recruiter SME",
    descriptionFr: "Accès complet aux profils, messagerie et publication limitée.",
    priceAmount: 45_000,
    interval: "MONTH",
    sortOrder: 2,
    isDefaultFree: false,
    quotas: [
      { key: "PROFILE_VIEWS_PER_MONTH", value: -1 },
      { key: "SEARCH_RESULTS_MAX", value: -1 },
      { key: "ADVANCED_FILTERS", value: 1 },
      { key: "CV_DOWNLOAD", value: 1 },
      { key: "MESSAGING", value: 1 },
      { key: "CONTACT_REQUESTS_PER_MONTH", value: 50 },
      { key: "FAVORITES_MAX", value: -1 },
      { key: "SAVED_SEARCH_ALERTS", value: 0 },
      { key: "JOB_POSTS_ACTIVE_MAX", value: 5 },
      { key: "TEAM_MEMBERS_MAX", value: 1 },
      { key: "PRIORITY_SUPPORT", value: 0 },
    ],
  },
  {
    code: "RECRUITER_PRO",
    audience: "RECRUITER",
    nameFr: "Recruteur Pro",
    nameEn: "Recruiter Pro",
    descriptionFr: "Volumes illimités, alertes de recherche et support prioritaire.",
    priceAmount: 150_000,
    interval: "MONTH",
    sortOrder: 3,
    isDefaultFree: false,
    quotas: [
      { key: "PROFILE_VIEWS_PER_MONTH", value: -1 },
      { key: "SEARCH_RESULTS_MAX", value: -1 },
      { key: "ADVANCED_FILTERS", value: 1 },
      { key: "CV_DOWNLOAD", value: 1 },
      { key: "MESSAGING", value: 1 },
      { key: "CONTACT_REQUESTS_PER_MONTH", value: -1 },
      { key: "FAVORITES_MAX", value: -1 },
      { key: "SAVED_SEARCH_ALERTS", value: 10 },
      { key: "JOB_POSTS_ACTIVE_MAX", value: -1 },
      { key: "TEAM_MEMBERS_MAX", value: 10 },
      { key: "PRIORITY_SUPPORT", value: 1 },
    ],
  },
  {
    code: "JOB_POST_SINGLE",
    audience: "RECRUITER",
    nameFr: "Publication unitaire",
    nameEn: "Single job post",
    descriptionFr: "Paiement unique pour publier une offre hors quota d'abonnement.",
    priceAmount: 20_000,
    interval: "ONE_TIME",
    sortOrder: 4,
    isDefaultFree: false,
    quotas: [{ key: "JOB_POSTS_ACTIVE_MAX", value: 1 }],
  },
  {
    code: "CANDIDATE_FREE",
    audience: "CANDIDATE",
    nameFr: "Candidat gratuit",
    nameEn: "Candidate free",
    descriptionFr: "Profil, candidatures et alertes standards gratuits.",
    priceAmount: 0,
    interval: "NONE",
    sortOrder: 5,
    isDefaultFree: true,
    quotas: [
      { key: "APPLY_TO_OFFERS", value: 1 },
      { key: "VISIBILITY_STATS", value: 0 },
      { key: "INSTANT_ALERTS", value: 0 },
      { key: "PROFILE_DIAGNOSIS", value: 0 },
      { key: "EARLY_ACCESS_OFFERS", value: 0 },
    ],
  },
  {
    code: "TALENT_PREMIUM_MONTHLY",
    audience: "CANDIDATE",
    nameFr: "Talent Premium mensuel",
    nameEn: "Talent Premium monthly",
    descriptionFr: "Alertes immédiates, stats de visibilité et diagnostic profil.",
    priceAmount: 2_500,
    interval: "MONTH",
    sortOrder: 6,
    isDefaultFree: false,
    quotas: [
      { key: "APPLY_TO_OFFERS", value: 1 },
      { key: "VISIBILITY_STATS", value: 1 },
      { key: "INSTANT_ALERTS", value: 1 },
      { key: "PROFILE_DIAGNOSIS", value: 1 },
      { key: "EARLY_ACCESS_OFFERS", value: 1 },
    ],
  },
  {
    code: "TALENT_PREMIUM_YEARLY",
    audience: "CANDIDATE",
    nameFr: "Talent Premium annuel",
    nameEn: "Talent Premium yearly",
    descriptionFr: "Mêmes avantages Talent Premium facturés à l'année.",
    priceAmount: 25_000,
    interval: "YEAR",
    sortOrder: 7,
    isDefaultFree: false,
    quotas: [
      { key: "APPLY_TO_OFFERS", value: 1 },
      { key: "VISIBILITY_STATS", value: 1 },
      { key: "INSTANT_ALERTS", value: 1 },
      { key: "PROFILE_DIAGNOSIS", value: 1 },
      { key: "EARLY_ACCESS_OFFERS", value: 1 },
    ],
  },
];

export async function seedPlans(prisma: PrismaClient) {
  for (const plan of PLANS) {
    const created = await prisma.plan.upsert({
      where: { code: plan.code },
      create: {
        code: plan.code,
        audience: plan.audience,
        nameFr: plan.nameFr,
        nameEn: plan.nameEn,
        descriptionFr: plan.descriptionFr,
        priceAmount: plan.priceAmount,
        currency: "XAF",
        interval: plan.interval,
        isActive: true,
        sortOrder: plan.sortOrder,
        isDefaultFree: plan.isDefaultFree,
      },
      update: {
        audience: plan.audience,
        nameFr: plan.nameFr,
        nameEn: plan.nameEn,
        descriptionFr: plan.descriptionFr,
        priceAmount: plan.priceAmount,
        interval: plan.interval,
        isActive: true,
        sortOrder: plan.sortOrder,
        isDefaultFree: plan.isDefaultFree,
      },
    });

    for (const quota of plan.quotas) {
      await prisma.planQuota.upsert({
        where: { planId_key: { planId: created.id, key: quota.key } },
        create: { planId: created.id, key: quota.key, value: quota.value },
        update: { value: quota.value },
      });
    }
  }
}
