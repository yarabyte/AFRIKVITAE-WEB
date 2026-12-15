import { notFound } from "next/navigation";

import {
  AvailabilityBadge,
  CompletenessCard,
  EmptyState,
  Logo,
  MatchScore,
  OfferCard,
  PremiumLock,
  PriceTag,
  QuotaBanner,
  StatTile,
  TalentCard,
} from "@/components/afrikvitae";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { ThemeToggle } from "./theme-toggle";

const BADGE_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "destructive",
  "domain",
  "available",
  "notice",
  "verified",
  "premium",
  "confidential",
  "pending",
  "reviewing",
  "shortlisted",
  "rejected",
  "hired",
] as const;

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "link",
  "destructive",
  "premium",
] as const;

export default function DevUiPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-on-surface text-3xl font-bold">UI kit — AFRIKVITAE</h1>
          <p className="text-on-surface-variant mt-1 text-sm">
            Vitrine des composants (développement uniquement).
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section className="space-y-4">
        <h2 className="font-heading text-on-surface text-xl font-semibold">Logo</h2>
        <div className="bg-surface-container-low flex flex-wrap items-center gap-6 rounded-lg p-4">
          <Logo variant="horizontal" />
          <Logo variant="icon" />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-on-surface text-xl font-semibold">Button</h2>
        <div className="flex flex-wrap gap-2">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm">sm</Button>
          <Button size="default">default</Button>
          <Button size="lg">lg</Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-on-surface text-xl font-semibold">Badge</h2>
        <div className="flex flex-wrap gap-2">
          {BADGE_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-on-surface text-xl font-semibold">Afrikvitae</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TalentCard
            talent={{
              id: "1",
              displayName: "Amina Nguema",
              headline: "Ingénieure data · 6 ans",
              domainLabel: "DATA · Data & IA",
              locationLabel: "Douala, Cameroun",
              availability: "IMMEDIATE",
              matchScore: 87,
            }}
          />
          <OfferCard
            offer={{
              id: "demo",
              title: "Chef de projet digital",
              organizationName: "Exemple SA",
              organizationVerified: true,
              domainNameFr: "Numérique",
              cityNameFr: "Yaoundé",
              countryNameFr: "Cameroun",
              excerpt: "Piloter la transformation digitale d'une organisation à impact.",
              publishedAt: new Date().toISOString(),
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <MatchScore score={92} />
          <AvailabilityBadge availability="IMMEDIATE" />
          <AvailabilityBadge availability="NOTICE" />
          <PriceTag amount={45000} suffix="par mois" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile label="Vues profil" value={128} hint="30 derniers jours" />
          <CompletenessCard percent={72} hint="Ajoutez une expérience pour progresser." />
          <QuotaBanner planLabel="Découverte" used={8} limit={10} unitLabel="contacts ce mois" />
        </div>
        <PremiumLock>
          <p className="text-on-surface p-6">
            Contenu masqué réservé aux formules Premium — aperçu flouté.
          </p>
        </PremiumLock>
        <EmptyState
          title="Aucun résultat"
          description="Modifiez vos filtres ou élargissez votre recherche."
          action={<Button variant="outline">Réinitialiser</Button>}
        />
      </section>

      <section className="bg-surface-container-lowest ring-outline-variant/40 space-y-4 rounded-xl p-6 ring-1">
        <h2 className="font-heading text-on-surface text-xl font-semibold">Section claire</h2>
        <p className="text-on-surface-variant text-sm">
          Tokens surface / on-surface sur fond clair (ou sombre selon le toggle).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button>Primaire</Button>
          <Button variant="premium">Premium</Button>
          <Badge variant="verified">Vérifié</Badge>
        </div>
      </section>

      <section className="bg-inverse-surface text-inverse-on-surface space-y-4 rounded-xl p-6">
        <h2 className="font-heading text-xl font-semibold">Section inverse</h2>
        <p className="text-sm opacity-90">
          Contraste inverse pour vérifier la lisibilité des accents.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button>Action</Button>
          <Badge variant="domain">ENG · Ingénierie</Badge>
        </div>
      </section>
    </main>
  );
}
