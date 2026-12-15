import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNextPath } from "@/lib/auth-redirect";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace AFRIKVITAE.",
};

export const instant = false;

type ConnexionPageProps = {
  searchParams: Promise<{ next?: string }>;
};

async function ConnexionContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);

  return (
    <AuthShell
      cover
      coverTitle="Bon retour sur AFRIKVITAE"
      coverSubtitle="Accédez à votre espace Candidat ou Recruteur en toute sécurité."
      footer={
        <p className="text-on-surface-variant flex flex-wrap items-center justify-center gap-1 text-center text-sm lg:justify-start">
          Nouveau sur AFRIKVITAE ?
          <Link href="/inscription" className="text-primary font-semibold hover:underline">
            Créer un compte
          </Link>
        </p>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-on-surface text-2xl font-bold sm:text-[34px] sm:leading-10">
            Bon retour sur AFRIKVITAE
          </h1>
          <p className="text-on-surface-variant text-sm">
            Connectez-vous à votre espace Candidat ou Recruteur.
          </p>
        </div>
        <SignInForm nextPath={nextPath} socialLoginEnabled={false} />
      </div>
    </AuthShell>
  );
}

export default function ConnexionPage({ searchParams }: ConnexionPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-on-surface-variant flex min-h-full flex-1 items-center justify-center p-6">
          Chargement…
        </div>
      }
    >
      <ConnexionContent searchParams={searchParams} />
    </Suspense>
  );
}
