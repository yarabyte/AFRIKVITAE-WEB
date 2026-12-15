"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Sparkles, UserRound } from "lucide-react";

import { PriceTag } from "@/components/afrikvitae/price-tag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type LandingPricingPlan = {
  code: string;
  nameFr: string;
  descriptionFr: string | null;
  priceAmount: number;
  interval: string;
  benefitsFr: string[];
  isDefaultFree: boolean;
  firstMonthFree?: boolean;
};

export type LandingPricingGroup = {
  audience: "CANDIDATE" | "RECRUITER";
  free: LandingPricingPlan[];
  month: LandingPricingPlan[];
  year: LandingPricingPlan[];
};

type LandingPricingTabsLabels = {
  candidate: string;
  recruiter: string;
  candidateLead: string;
  recruiterLead: string;
  intervalFree: string;
  intervalMonth: string;
  intervalYear: string;
  badgePremium: string;
  badgeRecommended: string;
  badgeFirstMonthFree: string;
  free: string;
  perMonth: string;
  perYear: string;
  oneTime: string;
  ctaFree: string;
  ctaPaid: string;
};

type LandingPricingTabsProps = {
  groups: LandingPricingGroup[];
  labels: LandingPricingTabsLabels;
  defaultAudience?: "CANDIDATE" | "RECRUITER";
};

type BillingInterval = "MONTH" | "YEAR";

function priceSuffix(interval: string, labels: LandingPricingTabsLabels) {
  if (interval === "MONTH") return labels.perMonth;
  if (interval === "YEAR") return labels.perYear;
  return labels.oneTime;
}

function signupHref(audience: "CANDIDATE" | "RECRUITER") {
  return audience === "CANDIDATE" ? "/inscription?role=CANDIDATE" : "/inscription?role=RECRUITER";
}

function PlanCard({
  plan,
  labels,
  audience,
  recommended,
}: {
  plan: LandingPricingPlan;
  labels: LandingPricingTabsLabels;
  audience: "CANDIDATE" | "RECRUITER";
  recommended?: boolean;
}) {
  const isFree = plan.priceAmount === 0;
  const href = signupHref(audience);

  return (
    <article
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-2xl p-5 transition-[transform,box-shadow] duration-[var(--animate-duration-state)] sm:p-6",
        recommended
          ? "bg-primary text-on-primary ring-primary shadow-md ring-1"
          : "bg-surface-container-lowest text-on-surface ring-outline-variant/35 hover:ring-primary/20 ring-1 hover:-translate-y-0.5 hover:shadow-md",
      )}
    >
      {recommended ? (
        <span className="bg-on-primary/15 text-on-primary absolute top-4 right-4 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wide uppercase">
          <Sparkles className="size-3" aria-hidden />
          {labels.badgeRecommended}
        </span>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pr-24">
        <Badge
          variant={isFree ? "available" : "premium"}
          className={cn(
            recommended &&
              "bg-on-primary/15 text-on-primary [a&]:hover:bg-on-primary/20 border-transparent",
          )}
        >
          {isFree ? labels.free : labels.badgePremium}
        </Badge>
        {plan.firstMonthFree ? (
          <Badge
            variant="available"
            className={cn(
              recommended &&
                "bg-on-primary/15 text-on-primary [a&]:hover:bg-on-primary/20 border-transparent",
            )}
          >
            {labels.badgeFirstMonthFree}
          </Badge>
        ) : null}
      </div>

      <h5
        className={cn(
          "font-heading mt-4 text-lg font-semibold text-balance",
          recommended ? "text-on-primary" : "text-on-surface",
        )}
      >
        {plan.nameFr}
      </h5>

      {plan.descriptionFr ? (
        <p
          className={cn(
            "mt-2 text-sm leading-relaxed",
            recommended ? "text-on-primary/85" : "text-on-surface-variant",
          )}
        >
          {plan.descriptionFr}
        </p>
      ) : null}

      <div className="mt-5 space-y-1.5">
        {isFree ? (
          <p
            className={cn(
              "font-heading text-3xl font-semibold tracking-tight",
              recommended ? "text-on-primary" : "text-tertiary",
            )}
          >
            {labels.free}
          </p>
        ) : (
          <>
            <PriceTag
              amount={plan.priceAmount}
              suffix={priceSuffix(plan.interval, labels)}
              className={cn(
                "text-3xl font-semibold tracking-tight",
                recommended && "text-on-primary [&_span]:text-on-primary/80",
              )}
            />
            {plan.firstMonthFree ? (
              <p
                className={cn(
                  "text-sm font-medium",
                  recommended ? "text-on-primary/85" : "text-tertiary",
                )}
              >
                {labels.badgeFirstMonthFree}
              </p>
            ) : null}
          </>
        )}
      </div>

      <ul
        className={cn(
          "mt-6 space-y-2.5 text-sm",
          recommended ? "text-on-primary/90" : "text-on-surface-variant",
        )}
      >
        {plan.benefitsFr.slice(0, 5).map((benefit) => (
          <li key={benefit} className="flex gap-2.5">
            <CheckCircle2
              className={cn(
                "mt-0.5 size-4 shrink-0",
                recommended ? "text-on-primary" : "text-tertiary",
              )}
              aria-hidden
            />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6">
        <Button
          asChild
          className={cn(
            "w-full",
            recommended ? "bg-on-primary text-primary hover:bg-on-primary/90" : undefined,
          )}
          variant={recommended ? "default" : isFree ? "outline" : "default"}
        >
          <Link href={href}>
            {isFree ? labels.ctaFree : labels.ctaPaid}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </article>
  );
}

function PricingGroupPanel({
  group,
  labels,
}: {
  group: LandingPricingGroup;
  labels: LandingPricingTabsLabels;
}) {
  const hasMonth = group.month.length > 0;
  const hasYear = group.year.length > 0;
  const showIntervalToggle = hasMonth && hasYear;

  const [interval, setInterval] = useState<BillingInterval>(hasMonth ? "MONTH" : "YEAR");

  const paidPlans = useMemo(() => {
    if (showIntervalToggle) {
      return interval === "MONTH" ? group.month : group.year;
    }
    if (hasMonth) return group.month;
    if (hasYear) return group.year;
    return [];
  }, [group.month, group.year, hasMonth, hasYear, interval, showIntervalToggle]);

  const visiblePlans = useMemo(() => [...group.free, ...paidPlans], [group.free, paidPlans]);

  const recommendedCode = useMemo(() => {
    const firstPaid = paidPlans[0];
    if (!firstPaid) return null;
    if (paidPlans.length === 1) return firstPaid.code;
    return paidPlans.reduce((best, plan) => (plan.priceAmount >= best.priceAmount ? plan : best))
      .code;
  }, [paidPlans]);

  const lead = group.audience === "CANDIDATE" ? labels.candidateLead : labels.recruiterLead;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-4">
        <p className="text-on-surface-variant max-w-2xl text-center text-sm leading-relaxed sm:text-base">
          {lead}
        </p>

        {showIntervalToggle ? (
          <div
            role="group"
            aria-label={`${labels.intervalMonth} / ${labels.intervalYear}`}
            className="bg-surface-container ring-outline-variant/30 inline-flex rounded-xl p-1 ring-1"
          >
            {(
              [
                ["MONTH", labels.intervalMonth],
                ["YEAR", labels.intervalYear],
              ] as const
            ).map(([value, title]) => (
              <button
                key={value}
                type="button"
                onClick={() => setInterval(value)}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-[var(--animate-duration-state)]",
                  interval === value
                    ? "bg-surface-container-lowest text-on-surface ring-primary/20 shadow-sm ring-1"
                    : "text-on-surface-variant hover:text-on-surface",
                )}
              >
                {title}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {visiblePlans.length > 0 ? (
        <div
          className={cn(
            "mx-auto grid w-full gap-4",
            visiblePlans.length === 1 && "max-w-xl",
            visiblePlans.length === 2 && "md:max-w-4xl md:grid-cols-2",
            visiblePlans.length >= 3 && "md:grid-cols-2 xl:grid-cols-3",
          )}
        >
          {visiblePlans.map((plan) => (
            <PlanCard
              key={`${plan.code}-${plan.interval}`}
              plan={plan}
              labels={labels}
              audience={group.audience}
              recommended={plan.code === recommendedCode}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function LandingPricingTabs({
  groups,
  labels,
  defaultAudience = "CANDIDATE",
}: LandingPricingTabsProps) {
  const initial =
    groups.find((group) => group.audience === defaultAudience)?.audience ??
    groups[0]?.audience ??
    "CANDIDATE";

  if (groups.length === 0) return null;

  return (
    <Tabs defaultValue={initial} className="mt-10 gap-8">
      <TabsList className="bg-surface-container text-on-surface-variant mx-auto grid h-auto w-full max-w-lg grid-cols-2 gap-1 rounded-2xl p-1.5 shadow-[inset_0_1px_0_color-mix(in_oklab,var(--color-on-surface)_4%,transparent)]">
        {groups.map((group) => {
          const isCandidate = group.audience === "CANDIDATE";
          const Icon = isCandidate ? UserRound : BriefcaseBusiness;
          return (
            <TabsTrigger
              key={group.audience}
              value={group.audience}
              className={cn(
                "h-12 gap-2 rounded-xl px-4 text-sm font-semibold sm:text-base",
                "data-[state=active]:bg-surface-container-lowest data-[state=active]:text-on-surface data-[state=active]:shadow-sm",
                isCandidate
                  ? "data-[state=active]:ring-primary/25 data-[state=active]:ring-1"
                  : "data-[state=active]:ring-secondary/30 data-[state=active]:ring-1",
              )}
            >
              <Icon className="size-4 sm:size-5" aria-hidden />
              {isCandidate ? labels.candidate : labels.recruiter}
            </TabsTrigger>
          );
        })}
      </TabsList>

      {groups.map((group) => (
        <TabsContent key={group.audience} value={group.audience} className="mt-0 outline-none">
          <PricingGroupPanel group={group} labels={labels} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
