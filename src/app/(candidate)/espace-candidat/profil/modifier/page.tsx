import Link from "next/link";

import { CandidatePageHeader } from "@/components/candidate/page-header";
import { Button } from "@/components/ui/button";

export const instant = false;

export default function CandidateProfileEditPage() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <CandidatePageHeader
        eyebrow="Espace candidat"
        title="Modifier mon profil"
        description="L'édition complète du profil (photo, expériences, CV, mobilité) arrive bientôt."
      />
      <div className="border-outline-variant bg-surface-container-lowest rounded-xl border p-5">
        <p className="text-on-surface-variant text-sm">
          En attendant, vous pouvez relire votre profil tel qu&apos;il est présenté aux recruteurs.
        </p>
        <Button asChild variant="secondary" className="mt-4 w-fit">
          <Link href="/espace-candidat/profil">Retour au profil</Link>
        </Button>
      </div>
    </div>
  );
}
