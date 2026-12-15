import Link from "next/link";

import { Button } from "@/components/ui/button";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function RecruiterOfferEditPlaceholder({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-8 text-center">
      <h1 className="font-heading text-on-surface text-2xl font-semibold">Modifier l&apos;offre</h1>
      <p className="text-on-surface-variant text-sm">
        Le formulaire d&apos;édition (maquette 11) arrive bientôt. Offre&nbsp;:{" "}
        <span className="text-on-surface font-mono">{id}</span>
      </p>
      <Button asChild variant="secondary" className="mx-auto w-fit">
        <Link href="/espace-recruteur/offres">Retour aux offres</Link>
      </Button>
    </div>
  );
}
