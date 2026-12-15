import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPageShell } from "@/components/layouts/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal");
  return { title: t("termsTitle") };
}

export default async function CguPage() {
  return (
    <LegalPageShell titleKey="termsTitle">
      <p>
        Les présentes conditions générales d&apos;utilisation (CGU) régissent l&apos;accès et
        l&apos;utilisation de la plateforme AFRIKVITAE (site web et applications mobiles). En créant
        un compte, vous acceptez ces conditions une fois la version définitive publiée.
      </p>
      <p>
        AFRIKVITAE est une plateforme de mise en relation : l&apos;abonnement ne garantit ni
        entretien ni recrutement. Les utilisateurs s&apos;engagent à fournir des informations
        exactes, à respecter la confidentialité des échanges et à n&apos;utiliser la plateforme
        qu&apos;à des fins professionnelles légitimes.
      </p>
      <p>
        Une version complète (responsabilité, résiliation, droit applicable, litiges) sera établie
        avec un conseil juridique avant le lancement commercial.
      </p>
    </LegalPageShell>
  );
}
