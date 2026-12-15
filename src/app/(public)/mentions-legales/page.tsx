import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPageShell } from "@/components/layouts/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal");
  return { title: t("mentionsTitle") };
}

export default async function MentionsLegalesPage() {
  return (
    <LegalPageShell titleKey="mentionsTitle">
      <p>
        Le présent site est édité par AFRIKVITAE. Les informations d&apos;éditeur (raison sociale,
        siège, RCS, directeur de la publication, hébergeur) seront complétées avant la mise en
        production.
      </p>
      <p>
        Contact provisoire : utilisez les canaux indiqués sur la plateforme une fois votre compte
        créé. Ce contenu est fourni à titre indicatif et sera soumis à validation juridique.
      </p>
      <p>
        L&apos;utilisation du site est régie par les conditions générales d&apos;utilisation et la
        politique de confidentialité accessibles depuis le pied de page.
      </p>
    </LegalPageShell>
  );
}
