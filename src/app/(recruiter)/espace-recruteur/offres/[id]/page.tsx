import Link from "next/link";

import { Button } from "@/components/ui/button";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function RecruiterOfferManagePlaceholder({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-8 text-center">
      <h1 className="font-heading text-on-surface text-2xl font-semibold">
        Gestion des candidatures
      </h1>
      <p className="text-on-surface-variant text-sm">
        Le kanban et la sélection confidentielle arrivent bientôt. Offre&nbsp;:{" "}
        <span className="text-on-surface font-mono">{id}</span>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button asChild variant="secondary">
          <Link href="/espace-recruteur/offres">Retour aux offres</Link>
        </Button>
        <Button asChild>
          <Link href={`/espace-recruteur/offres/${id}/modifier`}>Modifier l&apos;offre</Link>
        </Button>
      </div>
    </div>
  );
}
