import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  BrainCircuit,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  HardHat,
  HeartPulse,
  Landmark,
  Monitor,
  Shield,
  Smartphone,
  Truck,
  UserRound,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { EmptyState } from "@/components/afrikvitae/empty-state";
import { LandingPricingTabs } from "@/components/afrikvitae/landing-pricing-tabs";
import { OfferCard } from "@/components/afrikvitae/offer-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listPlans } from "@/server/services/billing-plans.service";
import { listPublicOffers } from "@/server/services/candidate-offers.service";
import { getReferentials } from "@/server/services/referentials";
import { groupPlansForLanding } from "@/lib/pricing-groups";
import { cn } from "@/lib/utils";

const DOMAIN_ICONS: Record<string, LucideIcon> = {
  "01": HardHat,
  "02": Monitor,
  "03": BrainCircuit,
  "04": Shield,
  "05": Landmark,
  "06": Truck,
  "07": Zap,
  "08": HeartPulse,
};

const DOMAIN_ACCENTS = [
  {
    icon: "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-on-primary",
    chip: "bg-primary/8 text-primary",
    glow: "group-hover:ring-primary/30",
  },
  {
    icon: "bg-secondary-container/55 text-secondary group-hover:bg-secondary group-hover:text-on-secondary",
    chip: "bg-secondary-container/45 text-on-secondary-container",
    glow: "group-hover:ring-secondary/35",
  },
  {
    icon: "bg-tertiary/10 text-tertiary group-hover:bg-tertiary group-hover:text-on-tertiary",
    chip: "bg-tertiary/8 text-tertiary",
    glow: "group-hover:ring-tertiary/30",
  },
] as const;

function domainIcon(code: string): LucideIcon {
  return DOMAIN_ICONS[code] ?? Building2;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return {
    title: { absolute: t("defaultTitle") },
    description: t("defaultDescription"),
  };
}

async function safeDomains() {
  "use cache";
  cacheLife("hours");
  try {
    const refs = await getReferentials();
    return refs.domains;
  } catch {
    return [];
  }
}

async function safeOffers() {
  "use cache";
  cacheLife("hours");
  try {
    const result = await listPublicOffers({ limit: 6 });
    return result.items;
  } catch {
    return [];
  }
}

async function safePlans() {
  "use cache";
  cacheLife("minutes");
  const result = await listPlans();
  return result.items;
}

export default async function LandingPage() {
  const t = await getTranslations("Landing");
  const tPricing = await getTranslations("Pricing");
  const [domains, offers, plans] = await Promise.all([safeDomains(), safeOffers(), safePlans()]);
  const pricingGroups = groupPlansForLanding(plans);

  const appStoreUrl = process.env.NEXT_PUBLIC_APP_STORE_URL;
  const playStoreUrl = process.env.NEXT_PUBLIC_PLAY_STORE_URL;
  const hasStoreLinks = Boolean(appStoreUrl || playStoreUrl);

  const candidateSteps = [
    { title: t("candidateStep1Title"), body: t("candidateStep1Body") },
    { title: t("candidateStep2Title"), body: t("candidateStep2Body") },
    { title: t("candidateStep3Title"), body: t("candidateStep3Body") },
  ];
  const recruiterSteps = [
    { title: t("recruiterStep1Title"), body: t("recruiterStep1Body") },
    { title: t("recruiterStep2Title"), body: t("recruiterStep2Body") },
    { title: t("recruiterStep3Title"), body: t("recruiterStep3Body") },
  ];
  const faqItems = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
    { q: t("faq5Q"), a: t("faq5A") },
  ];

  return (
    <main>
      {/* Cover hero */}
      <section className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden lg:min-h-[calc(100dvh-4.25rem)]">
        <Image
          src="/images/landing-hero-cover.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_30%]"
        />
        <div
          aria-hidden
          className="from-primary/88 via-primary/78 to-primary/62 absolute inset-0 bg-gradient-to-br"
        />
        <div
          aria-hidden
          className="from-primary/50 to-primary/20 absolute inset-0 bg-gradient-to-t via-transparent"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-secondary-container)_22%,transparent),transparent_45%)]"
        />

        <div className="relative mx-auto flex min-h-[calc(100dvh-4rem)] max-w-6xl flex-col justify-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid lg:min-h-[calc(100dvh-4.25rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-14 lg:py-16">
          <div className="max-w-2xl">
            <p className="font-heading text-on-primary/85 text-sm font-semibold tracking-[0.16em] uppercase">
              AFRIKVITAE
            </p>
            <h1 className="font-heading !text-on-primary mt-3 text-[1.85rem] leading-[1.12] font-bold tracking-tight text-balance sm:text-5xl sm:leading-[1.08] lg:text-[3.25rem]">
              {t("heroTitle")}
            </h1>
            <p className="text-on-primary/90 mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              {t("heroSubtitle")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                size="lg"
                className="bg-on-primary text-primary hover:bg-on-primary/90 w-full sm:w-auto"
                asChild
              >
                <Link href="/inscription">
                  {t("heroPrimaryCta")}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-on-primary/40 text-on-primary hover:bg-on-primary/10 hover:text-on-primary w-full bg-transparent sm:w-auto"
                asChild
              >
                <Link href="/offres">{t("heroSecondaryCta")}</Link>
              </Button>
            </div>
          </div>

          <div className="lg:w-full lg:max-w-md lg:justify-self-end">
            <h2 className="font-heading !text-on-primary text-lg font-semibold sm:text-xl">
              {t("chooseRole")}
            </h2>
            <div className="mt-4 grid gap-3">
              <Link
                href="/inscription?role=CANDIDATE"
                className="group bg-surface-container-lowest ring-outline-variant/30 focus-visible:ring-on-primary flex gap-4 rounded-xl p-4 shadow-lg ring-1 transition-[transform,box-shadow] duration-[var(--animate-duration-state)] hover:-translate-y-0.5 hover:shadow-xl focus-visible:ring-2 focus-visible:outline-none sm:p-5"
              >
                <span className="bg-primary-container/15 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
                  <UserRound className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-on-surface text-base font-semibold sm:text-lg">
                      {t("candidateTitle")}
                    </span>
                    <Badge variant="available">{t("candidateBadge")}</Badge>
                  </span>
                  <span className="text-on-surface-variant mt-1.5 block text-sm leading-relaxed">
                    {t("candidateBody")}
                  </span>
                  <span className="text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                    {t("candidateCta")}
                    <ArrowRight
                      className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </span>
              </Link>

              <Link
                href="/inscription?role=RECRUITER"
                className="group bg-surface-container-lowest ring-outline-variant/30 focus-visible:ring-on-primary flex gap-4 rounded-xl p-4 shadow-lg ring-1 transition-[transform,box-shadow] duration-[var(--animate-duration-state)] hover:-translate-y-0.5 hover:shadow-xl focus-visible:ring-2 focus-visible:outline-none sm:p-5"
              >
                <span className="bg-secondary-container/40 text-secondary flex size-11 shrink-0 items-center justify-center rounded-lg">
                  <BriefcaseBusiness className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-on-surface text-base font-semibold sm:text-lg">
                      {t("recruiterTitle")}
                    </span>
                    <Badge variant="notice">{t("recruiterBadge")}</Badge>
                  </span>
                  <span className="text-on-surface-variant mt-1.5 block text-sm leading-relaxed">
                    {t("recruiterBody")}
                  </span>
                  <span className="text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                    {t("recruiterCta")}
                    <ArrowRight
                      className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Domaines */}
      <section className="border-outline-variant/40 bg-surface-container-low relative isolate overflow-hidden border-b py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--color-primary)_10%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--color-secondary-container)_28%,transparent),transparent_50%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
                {t("domainsEyebrow")}
              </p>
              <h2 className="font-heading text-on-surface mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[2.125rem]">
                {t("domainsTitle")}
              </h2>
              <p className="text-on-surface-variant mt-3 max-w-xl text-base leading-relaxed">
                {t("domainsSubtitle")}
              </p>
            </div>
            <Link
              href="/offres"
              className="text-primary focus-visible:ring-ring inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold transition-transform duration-[var(--animate-duration-state)] hover:gap-2 focus-visible:ring-2 focus-visible:outline-none"
            >
              {t("domainsBrowseAll")}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </header>

          <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {domains.map((domain, index) => {
              const Icon = domainIcon(domain.code);
              const accent = DOMAIN_ACCENTS[index % DOMAIN_ACCENTS.length] ?? DOMAIN_ACCENTS[0];
              if (!accent) return null;
              const preview = domain.subDomains.slice(0, 2);
              const moreCount = Math.max(domain.subDomains.length - preview.length, 0);

              return (
                <li key={domain.id} className="min-h-0">
                  <Link
                    href={`/offres?domainId=${encodeURIComponent(domain.id)}`}
                    className={cn(
                      "group bg-surface-container-lowest ring-outline-variant/35 focus-visible:ring-ring relative flex h-full flex-col overflow-hidden rounded-2xl p-5 shadow-[0_1px_2px_color-mix(in_oklab,var(--color-on-surface)_4%,transparent)] ring-1 transition-[transform,box-shadow,ring-color] duration-[var(--animate-duration-state)] hover:-translate-y-1 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none sm:p-6",
                      accent.glow,
                    )}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -right-8 -bottom-10 size-28 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-primary)_8%,transparent),transparent_70%)] opacity-0 transition-opacity duration-[var(--animate-duration-enter)] group-hover:opacity-100"
                    />
                    <span
                      className={cn(
                        "relative flex size-12 items-center justify-center rounded-xl transition-colors duration-[var(--animate-duration-state)]",
                        accent.icon,
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="font-heading text-on-surface relative mt-5 text-base leading-snug font-semibold text-balance sm:text-[1.0625rem]">
                      {domain.nameFr}
                    </span>
                    {preview.length > 0 ? (
                      <span className="relative mt-4 flex flex-wrap gap-1.5">
                        {preview.map((sub) => (
                          <span
                            key={sub.id}
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[0.6875rem] leading-none font-medium",
                              accent.chip,
                            )}
                          >
                            {sub.nameFr}
                          </span>
                        ))}
                        {moreCount > 0 ? (
                          <span className="bg-surface-container text-on-surface-variant rounded-full px-2.5 py-1 font-mono text-[0.6875rem] leading-none font-medium tabular-nums">
                            {t("domainMoreSpecialties", { count: moreCount })}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                    <span className="text-primary relative mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold">
                      {t("domainSeeOffers")}
                      <ArrowRight
                        className="size-3.5 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="border-outline-variant/40 bg-background relative isolate overflow-hidden border-b py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-primary)_8%,transparent),transparent_50%),radial-gradient(ellipse_at_bottom_left,color-mix(in_oklab,var(--color-secondary-container)_22%,transparent),transparent_48%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <header className="mx-auto max-w-2xl text-center">
            <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
              {t("howEyebrow")}
            </p>
            <h2 className="font-heading text-on-surface mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[2.125rem]">
              {t("howTitle")}
            </h2>
            <p className="text-on-surface-variant mt-3 text-base leading-relaxed">
              {t("howSubtitle")}
            </p>
          </header>

          <div className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-2 lg:gap-8">
            {(
              [
                {
                  key: "candidate",
                  image: "/images/landing-how-candidate.jpg",
                  imageAlt: t("howCandidateImageAlt"),
                  title: t("howCandidate"),
                  badge: t("candidateBadge"),
                  badgeVariant: "available" as const,
                  lead: t("howCandidateLead"),
                  steps: candidateSteps,
                  href: "/inscription?role=CANDIDATE",
                  cta: t("candidateCta"),
                  accent: "primary" as const,
                  Icon: UserRound,
                },
                {
                  key: "recruiter",
                  image: "/images/landing-how-recruiter.jpg",
                  imageAlt: t("howRecruiterImageAlt"),
                  title: t("howRecruiter"),
                  badge: t("recruiterBadge"),
                  badgeVariant: "notice" as const,
                  lead: t("howRecruiterLead"),
                  steps: recruiterSteps,
                  href: "/inscription?role=RECRUITER",
                  cta: t("recruiterCta"),
                  accent: "secondary" as const,
                  Icon: BriefcaseBusiness,
                },
              ] as const
            ).map((panel) => {
              const isPrimary = panel.accent === "primary";
              return (
                <article
                  key={panel.key}
                  className={cn(
                    "group bg-surface-container-lowest ring-outline-variant/35 relative flex flex-col overflow-hidden rounded-2xl shadow-[0_1px_2px_color-mix(in_oklab,var(--color-on-surface)_4%,transparent)] ring-1 transition-[transform,box-shadow,ring-color] duration-[var(--animate-duration-enter)] hover:-translate-y-1 hover:shadow-lg",
                    isPrimary ? "hover:ring-primary/30" : "hover:ring-secondary/35",
                  )}
                >
                  <div className="relative aspect-[16/10] overflow-hidden sm:aspect-[5/3]">
                    <Image
                      src={panel.image}
                      alt={panel.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-[#191B23]/88 via-[#191B23]/35 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "flex size-9 items-center justify-center rounded-lg backdrop-blur-sm",
                              isPrimary
                                ? "bg-primary/90 text-on-primary"
                                : "bg-secondary-container/95 text-on-secondary-container",
                            )}
                          >
                            <panel.Icon className="size-4" aria-hidden />
                          </span>
                          <h3 className="font-heading text-xl font-semibold tracking-tight text-white sm:text-2xl">
                            {panel.title}
                          </h3>
                        </div>
                      </div>
                      <Badge variant={panel.badgeVariant} className="shrink-0 shadow-sm">
                        {panel.badge}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-7">
                    <p className="text-on-surface-variant text-sm leading-relaxed sm:text-base">
                      {panel.lead}
                    </p>

                    <ol className="mt-6 space-y-0 sm:mt-7">
                      {panel.steps.map((step, i) => (
                        <li key={step.title} className="relative flex gap-4">
                          <div className="flex w-9 shrink-0 flex-col items-center">
                            <span
                              className={cn(
                                "ring-surface-container-lowest relative z-10 flex size-9 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums ring-4",
                                isPrimary
                                  ? "bg-primary text-on-primary"
                                  : "bg-secondary text-on-secondary",
                              )}
                            >
                              {i + 1}
                            </span>
                            {i < panel.steps.length - 1 ? (
                              <span
                                aria-hidden
                                className={cn(
                                  "mt-1 w-px flex-1",
                                  isPrimary
                                    ? "from-primary/50 to-outline-variant/40 bg-gradient-to-b"
                                    : "from-secondary/50 to-outline-variant/40 bg-gradient-to-b",
                                )}
                              />
                            ) : null}
                          </div>
                          <div
                            className={cn("min-w-0 pb-6", i === panel.steps.length - 1 && "pb-0")}
                          >
                            <p className="font-heading text-on-surface text-base font-semibold">
                              {step.title}
                            </p>
                            <p className="text-on-surface-variant mt-1.5 text-sm leading-relaxed">
                              {step.body}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <div className="border-outline-variant/40 mt-auto border-t pt-5">
                      <Button
                        asChild
                        variant="outline"
                        className={cn(
                          "w-full justify-between sm:w-auto",
                          isPrimary
                            ? "border-primary/30 text-primary hover:bg-primary/5"
                            : "border-secondary/35 text-secondary hover:bg-secondary-container/30",
                        )}
                      >
                        <Link href={panel.href}>
                          {panel.cta}
                          <ArrowRight
                            className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Offres */}
      <section className="border-outline-variant/40 bg-background relative isolate overflow-hidden border-b py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--color-primary)_10%,transparent),transparent_48%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--color-tertiary)_9%,transparent),transparent_45%)]"
        />
        <div
          aria-hidden
          className="via-primary/25 pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
                  {t("offersEyebrow")}
                </p>
                {offers.length > 0 ? (
                  <span className="bg-primary/8 text-primary ring-primary/15 rounded-full px-3 py-1 font-mono text-xs font-semibold tabular-nums ring-1">
                    {t("offersCount", { count: offers.length })}
                  </span>
                ) : null}
              </div>
              <h2 className="font-heading text-on-surface mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[2.125rem]">
                {t("offersTitle")}
              </h2>
              <p className="text-on-surface-variant mt-3 max-w-xl text-base leading-relaxed">
                {t("offersSubtitle")}
              </p>
            </div>
            <Button
              variant="outline"
              asChild
              className="bg-surface-container-lowest hidden w-fit lg:inline-flex"
            >
              <Link href="/offres">
                {t("offersAll")}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </header>

          {offers.length === 0 ? (
            <div className="bg-surface-container-lowest ring-outline-variant/35 mt-10 rounded-2xl p-2 ring-1">
              <EmptyState title={t("offersEmpty")} />
            </div>
          ) : (
            <div className="mt-10 space-y-5 lg:mt-12 lg:space-y-6">
              {offers[0] ? (
                <OfferCard
                  key={offers[0].id}
                  offer={offers[0]}
                  featured
                  featuredLabel={t("offerFeatured")}
                  className="min-h-[14rem]"
                  ctaLabel={t("offerSee")}
                />
              ) : null}

              {offers.length > 1 ? (
                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {offers.slice(1).map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      className="h-full"
                      ctaLabel={t("offerSee")}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          )}

          <div className="bg-surface-container-low/80 ring-outline-variant/35 mt-10 flex flex-col items-stretch justify-between gap-4 rounded-2xl px-5 py-5 ring-1 sm:flex-row sm:items-center sm:px-7">
            <p className="text-on-surface-variant text-sm leading-relaxed sm:max-w-md">
              {t("offersBrowseHint")}
            </p>
            <Button asChild className="w-full shrink-0 sm:w-auto">
              <Link href="/offres">
                {t("offersAll")}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Tarifs */}
      <section className="border-outline-variant/40 bg-surface-container-low relative isolate overflow-hidden border-b py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-primary)_9%,transparent),transparent_48%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--color-secondary-container)_24%,transparent),transparent_45%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <header className="mx-auto max-w-2xl text-center">
            <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
              {t("pricingEyebrow")}
            </p>
            <h2 className="font-heading text-on-surface mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[2.125rem]">
              {t("pricingTitle")}
            </h2>
            <p className="text-on-surface-variant mt-3 text-base leading-relaxed">
              {t("pricingSubtitle")}
            </p>
          </header>

          <LandingPricingTabs
            groups={pricingGroups}
            labels={{
              candidate: t("planAudienceCandidate"),
              recruiter: t("planAudienceRecruiter"),
              candidateLead: t("pricingAudienceCandidateLead"),
              recruiterLead: t("pricingAudienceRecruiterLead"),
              intervalFree: t("pricingIntervalFree"),
              intervalMonth: t("pricingIntervalMonth"),
              intervalYear: t("pricingIntervalYear"),
              badgePremium: t("pricingBadgePremium"),
              badgeRecommended: t("pricingBadgeRecommended"),
              badgeFirstMonthFree: t("pricingBadgeFirstMonthFree"),
              free: tPricing("free"),
              perMonth: tPricing("perMonth"),
              perYear: tPricing("perYear"),
              oneTime: tPricing("oneTime"),
              ctaFree: t("pricingCtaFree"),
              ctaPaid: t("pricingCtaPaid"),
            }}
          />

          <div className="bg-surface-container-lowest/80 ring-outline-variant/35 mx-auto mt-10 flex max-w-3xl flex-col items-center gap-4 rounded-2xl px-5 py-5 text-center ring-1 sm:px-8">
            <p className="text-on-surface-variant text-sm leading-relaxed">
              {t("pricingDisclaimer")}
            </p>
            <Button variant="outline" asChild className="bg-surface-container-lowest">
              <Link href="/tarifs">
                {t("pricingAll")}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Apps */}
      <section className="border-outline-variant/40 bg-background relative isolate overflow-hidden border-b py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="bg-primary text-on-primary relative overflow-hidden rounded-[1.75rem] shadow-[0_12px_40px_color-mix(in_oklab,var(--color-primary)_28%,transparent)]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--color-secondary-container)_28%,transparent),transparent_42%),linear-gradient(135deg,color-mix(in_oklab,var(--color-primary-container)_55%,transparent),transparent_60%)]"
            />
            <div
              aria-hidden
              className="bg-on-primary/10 pointer-events-none absolute -right-16 -bottom-20 size-64 rounded-full blur-2xl"
            />

            <div className="relative grid items-center gap-10 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12 lg:px-12 lg:py-12">
              <div className="max-w-xl">
                <p className="font-heading text-on-primary/75 text-sm font-semibold tracking-[0.14em] uppercase">
                  {t("appsEyebrow")}
                </p>
                <h2 className="font-heading !text-on-primary mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl lg:text-[2.125rem]">
                  {t("appsTitle")}
                </h2>
                <p className="text-on-primary/88 mt-3 text-base leading-relaxed">
                  {t("appsSubtitle")}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {appStoreUrl ? (
                    <Button
                      size="lg"
                      className="bg-on-primary text-primary hover:bg-on-primary/90"
                      asChild
                    >
                      <a href={appStoreUrl} target="_blank" rel="noopener noreferrer">
                        {t("appStore")}
                        <ArrowRight className="size-4" aria-hidden />
                      </a>
                    </Button>
                  ) : (
                    <span className="bg-on-primary/12 text-on-primary ring-on-primary/20 inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ring-1">
                      <Smartphone className="size-4" aria-hidden />
                      {t("appsIos")}
                    </span>
                  )}
                  {playStoreUrl ? (
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-on-primary/40 text-on-primary hover:bg-on-primary/10 hover:text-on-primary bg-transparent"
                      asChild
                    >
                      <a href={playStoreUrl} target="_blank" rel="noopener noreferrer">
                        {t("playStore")}
                        <ArrowRight className="size-4" aria-hidden />
                      </a>
                    </Button>
                  ) : (
                    <span className="bg-on-primary/12 text-on-primary ring-on-primary/20 inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ring-1">
                      <Monitor className="size-4" aria-hidden />
                      {t("appsAndroid")}
                    </span>
                  )}
                  {!hasStoreLinks ? (
                    <span className="bg-secondary-container text-on-secondary-container inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold">
                      {t("appsSoon")}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="relative mx-auto flex w-full max-w-sm items-end justify-center gap-4 lg:justify-end">
                <div
                  aria-hidden
                  className="bg-on-primary/15 absolute inset-x-8 bottom-0 h-20 rounded-full blur-2xl"
                />
                <div className="border-on-primary/25 bg-on-primary/10 relative mb-2 hidden h-44 w-[5.5rem] rotate-[-8deg] rounded-[1.6rem] border shadow-lg backdrop-blur-sm sm:block">
                  <div className="bg-on-primary/25 mx-auto mt-2 h-1.5 w-10 rounded-full" />
                  <div className="mt-5 space-y-2 px-3">
                    <div className="bg-on-primary/30 h-2 w-10 rounded-full" />
                    <div className="bg-on-primary/20 h-2 w-14 rounded-full" />
                    <div className="bg-on-primary/15 mt-4 h-16 rounded-xl" />
                  </div>
                </div>
                <div className="border-on-primary/35 from-on-primary/20 to-on-primary/5 ring-on-primary/15 relative z-10 h-52 w-28 rounded-[1.85rem] border bg-gradient-to-b shadow-xl ring-1 backdrop-blur-sm sm:h-56 sm:w-[7.25rem]">
                  <div className="bg-on-primary/35 mx-auto mt-2.5 h-1.5 w-12 rounded-full" />
                  <div className="mt-6 flex flex-col items-center gap-3 px-3">
                    <span className="bg-on-primary/20 text-on-primary ring-on-primary/25 flex size-12 items-center justify-center rounded-2xl ring-1">
                      <Smartphone className="size-6" aria-hidden />
                    </span>
                    <div className="w-full space-y-2">
                      <div className="bg-on-primary/40 h-2 w-16 rounded-full" />
                      <div className="bg-on-primary/20 h-2 w-full rounded-full" />
                      <div className="bg-on-primary/15 h-2 w-3/4 rounded-full" />
                    </div>
                    <div className="mt-2 grid w-full grid-cols-2 gap-1.5">
                      <div className="bg-on-primary/15 h-10 rounded-lg" />
                      <div className="bg-secondary-container/40 h-10 rounded-lg" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-surface-container-low relative isolate overflow-hidden py-16 sm:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-primary)_8%,transparent),transparent_50%),radial-gradient(ellipse_at_bottom_left,color-mix(in_oklab,var(--color-secondary-container)_18%,transparent),transparent_48%)]"
        />
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
          <header className="mx-auto max-w-2xl text-center">
            <p className="font-heading text-primary text-sm font-semibold tracking-[0.14em] uppercase">
              {t("faqEyebrow")}
            </p>
            <h2 className="font-heading text-on-surface mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-[2.125rem]">
              {t("faqTitle")}
            </h2>
            <p className="text-on-surface-variant mt-3 text-base leading-relaxed">
              {t("faqSubtitle")}
            </p>
          </header>

          <div className="mt-10 space-y-3">
            {faqItems.map((item, index) => (
              <details
                key={item.q}
                className="group bg-surface-container-lowest ring-outline-variant/35 open:ring-primary/25 overflow-hidden rounded-2xl shadow-[0_1px_2px_color-mix(in_oklab,var(--color-on-surface)_4%,transparent)] ring-1 transition-[box-shadow,ring-color] duration-[var(--animate-duration-state)] open:shadow-md"
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-4 marker:content-none sm:items-center sm:gap-4 sm:px-5 sm:py-5 [&::-webkit-details-marker]:hidden">
                  <span className="bg-primary/10 text-primary mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums sm:mt-0">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-heading text-on-surface min-w-0 flex-1 text-base leading-snug font-semibold sm:text-[1.0625rem]">
                    {item.q}
                  </span>
                  <span className="bg-surface-container text-on-surface-variant group-open:bg-primary group-open:text-on-primary flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-[var(--animate-duration-state)]">
                    <ChevronDown
                      className="size-4 transition-transform duration-[var(--animate-duration-enter)] group-open:rotate-180"
                      aria-hidden
                    />
                  </span>
                </summary>
                <div className="border-outline-variant/40 border-t px-4 pb-5 sm:px-5">
                  <p className="text-on-surface-variant pt-4 pl-0 text-sm leading-relaxed sm:pl-12 sm:text-base">
                    {item.a}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
