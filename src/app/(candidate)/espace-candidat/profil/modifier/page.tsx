import Link from "next/link";

import { Button } from "@/components/ui/button";

export const instant = false;

export default function CandidateProfileEditPage() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <p className="text-on-surface-variant text-sm">Espace Expert</p>
        <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
          Modifier mon profil
        </h1>
        <p className="text-on-surface-variant mt-2 text-sm">
          L&apos;édition complète du profil (photo, expériences, CV, mobilité) arrive bientôt.
        </p>
      </div>
      <Button asChild variant="secondary" className="w-fit">
        <Link href="/espace-candidat/profil">Retour au profil</Link>
      </Button>
    </div>
  );
}
