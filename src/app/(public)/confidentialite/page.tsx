import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPageShell } from "@/components/layouts/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal");
  return { title: t("privacyTitle") };
}

export default async function ConfidentialitePage() {
  return (
    <LegalPageShell titleKey="privacyTitle">
      <p>
        AFRIKVITAE traite des données personnelles pour mettre en relation les expertises africaines
        et les recruteurs. Les coordonnées personnelles d&apos;un candidat (e-mail, téléphone) ne
        sont jamais exposées aux recruteurs via l&apos;interface : le contact passe par la
        messagerie après acceptation.
      </p>
      <p>
        Les données sont collectées pour créer et gérer les comptes, permettre le matching, la
        messagerie, la facturation et le respect des obligations légales. Une politique détaillée
        (base légale, durées de conservation, droits RGPD / loi camerounaise applicable) sera
        publiée après validation juridique.
      </p>
      <p>
        Lors de la création de son profil, un candidat peut demander la lecture automatique de son
        CV. Avec son accord explicite, le fichier est alors transmis à Anthropic, fournisseur du
        service d&apos;intelligence artificielle, uniquement pour proposer des informations à
        reporter dans le profil. Rien n&apos;est ajouté au profil sans sa validation, et la saisie
        manuelle reste toujours possible.
      </p>
      <p>
        À l&apos;ouverture d&apos;une offre, un candidat peut aussi demander une estimation de
        compatibilité. Avec son accord, donné une fois, son profil professionnel est transmis à
        Anthropic, sans le CV, le nom, l&apos;e-mail ni le téléphone. L&apos;avis obtenu est
        consultatif : il ne bloque pas la candidature et ne garantit ni entretien ni recrutement.
      </p>
      <p>
        Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données via les
        paramètres de compte, sous réserve des obligations légales de conservation.
      </p>
    </LegalPageShell>
  );
}
