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
        Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données via les
        paramètres de compte, sous réserve des obligations légales de conservation.
      </p>
    </LegalPageShell>
  );
}
