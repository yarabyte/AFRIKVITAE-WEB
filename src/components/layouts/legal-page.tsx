import { getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";

type LegalPageProps = {
  titleKey: "mentionsTitle" | "privacyTitle" | "termsTitle";
  children: React.ReactNode;
};

export async function LegalPageShell({ titleKey, children }: LegalPageProps) {
  const t = await getTranslations("Legal");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Badge variant="pending" className="mb-4">
        {t("provisional")}
      </Badge>
      <h1 className="font-heading text-on-surface text-3xl font-bold">{t(titleKey)}</h1>
      <div className="prose-afrikvitae text-on-surface-variant mt-8 space-y-4 text-sm leading-relaxed">
        {children}
      </div>
    </main>
  );
}
