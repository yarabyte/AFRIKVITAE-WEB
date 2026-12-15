import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NewOfferPlaceholderPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-8 text-center">
      <h1 className="font-heading text-on-surface text-2xl font-semibold">Publier une offre</h1>
      <p className="text-on-surface-variant text-sm">
        Le formulaire de création (maquette 11) arrive bientôt.
      </p>
      <Button asChild variant="secondary" className="mx-auto w-fit">
        <Link href="/espace-recruteur/offres">Retour aux offres</Link>
      </Button>
    </div>
  );
}
