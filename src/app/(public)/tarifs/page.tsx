import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";

import { LandingPricingTabs } from "@/components/afrikvitae/landing-pricing-tabs";
import { PriceTag } from "@/components/afrikvitae/price-tag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { groupPlansForLanding } from "@/lib/pricing-groups";
import { listPlans } from "@/server/services/billing-plans.service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pricing");
  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

async function safePlans() {
  "use cache";
  cacheLife("minutes");
  const result = await listPlans();
  return result.items;
}

export default async function PricingPage() {
  const t = await getTranslations("Pricing");
  const tLanding = await getTranslations("Landing");
  const plans = await safePlans();
  const pricingGroups = groupPlansForLanding(plans);
  const oneTimePlans = plans
    .filter((plan) => plan.interval === "ONE_TIME")
    .sort((a, b) => a.sortOrder - b.sortOrder || a.priceAmount - b.priceAmount);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mx-auto max-w-2xl text-center">
        <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
          {tLanding("pricingEyebrow")}
        </p>
        <h1 className="font-heading text-on-surface mt-3 text-3xl font-bold sm:text-4xl">
          {tLanding("pricingTitle")}
        </h1>
        <p className="text-on-surface-variant mt-3 text-base leading-relaxed">
          {tLanding("pricingSubtitle")}
        </p>
      </header>

      {pricingGroups.length === 0 ? (
        <p className="text-on-surface-variant mt-10 text-center text-sm">
          Les formules seront bientôt disponibles.
        </p>
      ) : (
        <LandingPricingTabs
          groups={pricingGroups}
          labels={{
            candidate: tLanding("planAudienceCandidate"),
            recruiter: tLanding("planAudienceRecruiter"),
            candidateLead: tLanding("pricingAudienceCandidateLead"),
            recruiterLead: tLanding("pricingAudienceRecruiterLead"),
            intervalFree: tLanding("pricingIntervalFree"),
            intervalMonth: tLanding("pricingIntervalMonth"),
            intervalYear: tLanding("pricingIntervalYear"),
            badgePremium: tLanding("pricingBadgePremium"),
            badgeRecommended: tLanding("pricingBadgeRecommended"),
            badgeFirstMonthFree: tLanding("pricingBadgeFirstMonthFree"),
            free: t("free"),
            perMonth: t("perMonth"),
            perYear: t("perYear"),
            oneTime: t("oneTime"),
            ctaFree: tLanding("pricingCtaFree"),
            ctaPaid: tLanding("pricingCtaPaid"),
          }}
        />
      )}

      {oneTimePlans.length > 0 ? (
        <section className="border-outline-variant/40 mt-16 border-t pt-12">
          <header className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-on-surface text-2xl font-semibold">
              {t("oneTimeSectionTitle")}
            </h2>
            <p className="text-on-surface-variant mt-2 text-sm leading-relaxed">
              {t("oneTimeSectionSubtitle")}
            </p>
          </header>
          <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-2">
            {oneTimePlans.map((plan) => (
              <article
                key={plan.code}
                className="bg-surface-container-lowest ring-outline-variant/35 flex flex-col gap-3 rounded-2xl p-6 ring-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-on-surface text-lg font-semibold">
                    {plan.nameFr}
                  </h3>
                  <Badge variant="premium">
                    {plan.audience === "CANDIDATE" ? "Candidat" : "Recruteur"}
                  </Badge>
                </div>
                {plan.descriptionFr ? (
                  <p className="text-on-surface-variant text-sm">{plan.descriptionFr}</p>
                ) : null}
                <PriceTag amount={plan.priceAmount} className="text-lg" suffix={t("oneTime")} />
                <ul className="text-on-surface-variant mt-1 flex-1 space-y-1.5 text-sm">
                  {plan.benefitsFr.map((benefit) => (
                    <li key={benefit}>· {benefit}</li>
                  ))}
                </ul>
                <Button className="mt-2 w-fit" asChild>
                  <Link
                    href={
                      plan.audience === "CANDIDATE"
                        ? "/inscription?role=CANDIDATE"
                        : "/inscription?role=RECRUITER"
                    }
                  >
                    {t("cta")}
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <p className="text-on-surface-variant mx-auto mt-10 max-w-3xl text-center text-sm">
        {t("disclaimer")}
      </p>
    </main>
  );
}
