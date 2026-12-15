import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowRight, BriefcaseBusiness, UserRound } from "lucide-react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { Badge } from "@/components/ui/badge";
import { parseSignupRole } from "@/lib/auth-redirect";
import { getReferentials } from "@/server/services/referentials";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte AFRIKVITAE candidat ou recruteur.",
};

export const instant = false;

type InscriptionPageProps = {
  searchParams: Promise<{ role?: string }>;
};

async function InscriptionContent({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const params = await searchParams;
  const role = parseSignupRole(params.role);

  if (!role) {
    return (
      <AuthShell
        cover
        coverTitle="Rejoignez AFRIKVITAE"
        coverSubtitle="Un compte pour les candidats et un parcours dédié aux recruteurs — inscription gratuite."
        footer={
          <p className="text-on-surface-variant text-center text-sm lg:text-left">
            Déjà inscrit ?{" "}
            <Link href="/connexion" className="text-primary font-semibold hover:underline">
              Se connecter
            </Link>
          </p>
        }
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 text-center sm:text-left">
            <p className="font-heading text-primary text-xs font-semibold tracking-[0.14em] uppercase">
              AFRIKVITAE
            </p>
            <h1 className="font-heading text-on-surface text-2xl font-bold tracking-tight sm:text-[2rem] sm:leading-tight">
              Créer un compte
            </h1>
            <p className="text-on-surface-variant text-sm leading-relaxed">
              Choisissez votre parcours pour commencer. L&apos;inscription est gratuite.
            </p>
          </div>

          <div className="grid gap-3">
            <Link
              href="/inscription?role=candidat"
              className="group bg-surface-container-low/80 ring-outline-variant/45 hover:bg-surface-container-lowest hover:ring-primary/25 focus-visible:ring-ring flex gap-4 rounded-xl p-4 ring-1 transition-[transform,box-shadow,background-color] duration-[var(--animate-duration-state)] hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="bg-primary-container/15 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
                <UserRound className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-on-surface text-base font-semibold">
                    Candidat / Expert
                  </span>
                  <Badge variant="available">Gratuit</Badge>
                </span>
                <span className="text-on-surface-variant mt-1.5 block text-sm leading-relaxed">
                  Créez votre profil, publiez votre CV et recevez des offres ciblées.
                </span>
                <span className="text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                  Je suis candidat
                  <ArrowRight
                    className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </span>
              </span>
            </Link>

            <Link
              href="/inscription?role=recruteur"
              className="group bg-surface-container-low/80 ring-outline-variant/45 hover:bg-surface-container-lowest hover:ring-secondary/30 focus-visible:ring-ring flex gap-4 rounded-xl p-4 ring-1 transition-[transform,box-shadow,background-color] duration-[var(--animate-duration-state)] hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="bg-secondary-container/40 text-secondary flex size-11 shrink-0 items-center justify-center rounded-lg">
                <BriefcaseBusiness className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-on-surface text-base font-semibold">
                    Recruteur
                  </span>
                  <Badge variant="notice">Découverte</Badge>
                </span>
                <span className="text-on-surface-variant mt-1.5 block text-sm leading-relaxed">
                  Recherchez des profils qualifiés par domaine, mobilité et disponibilité.
                </span>
                <span className="text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                  Je recrute
                  <ArrowRight
                    className="size-4 transition-transform duration-[var(--animate-duration-state)] group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </span>
              </span>
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  const canonical = role === "CANDIDATE" ? "candidat" : "recruteur";
  if (params.role !== canonical && params.role?.toLowerCase() !== canonical) {
    const upper = params.role?.toUpperCase();
    if (upper === "CANDIDATE" || upper === "RECRUITER") {
      redirect(`/inscription?role=${canonical}`);
    }
  }

  const refs = await getReferentials();
  const domains = refs.domains.map((domain) => ({
    id: domain.id,
    code: domain.code,
    nameFr: domain.nameFr,
  }));
  const countries = refs.countries.map((country) => ({
    id: country.id,
    nameFr: country.nameFr,
    cities: country.cities.map((city) => ({
      id: city.id,
      nameFr: city.nameFr,
    })),
  }));

  return <SignUpForm role={role} domains={domains} countries={countries} />;
}

export default function InscriptionPage({ searchParams }: InscriptionPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-on-surface-variant flex min-h-full flex-1 items-center justify-center p-6">
          Chargement…
        </div>
      }
    >
      <InscriptionContent searchParams={searchParams} />
    </Suspense>
  );
}
