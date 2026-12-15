import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { EmptyState } from "@/components/afrikvitae/empty-state";
import { OfferCard } from "@/components/afrikvitae/offer-card";
import { Badge } from "@/components/ui/badge";
import { listPublicOffers } from "@/server/services/candidate-offers.service";
import { getReferentials } from "@/server/services/referentials";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Offers");
  const tMeta = await getTranslations("Meta");
  return {
    title: t("title"),
    description: t("subtitle"),
    openGraph: {
      title: t("title"),
      description: t("subtitle"),
      siteName: tMeta("siteName"),
    },
  };
}

async function safeDomains() {
  try {
    const refs = await getReferentials();
    return refs.domains;
  } catch {
    return [];
  }
}

async function safeOffers(domainId?: string) {
  try {
    const result = await listPublicOffers({
      limit: 50,
      ...(domainId ? { domainId } : {}),
    });
    return result.items;
  } catch {
    return [];
  }
}

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{ domainId?: string }>;
}) {
  const t = await getTranslations("Offers");
  const { domainId } = await searchParams;
  const [domains, offers] = await Promise.all([safeDomains(), safeOffers(domainId)]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-on-surface text-3xl font-bold">{t("title")}</h1>
      <p className="text-on-surface-variant mt-2">{t("subtitle")}</p>

      <div className="mt-8">
        <p className="text-on-surface mb-3 text-sm font-medium">{t("filterDomain")}</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/offres">
            <Badge variant={!domainId ? "default" : "outline"}>{t("allDomains")}</Badge>
          </Link>
          {domains.map((domain) => (
            <Link key={domain.id} href={`/offres?domainId=${encodeURIComponent(domain.id)}`}>
              <Badge variant={domainId === domain.id ? "default" : "domain"}>
                {domain.code} · {domain.nameFr}
              </Badge>
            </Link>
          ))}
        </div>
      </div>

      {offers.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={t("empty")} />
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </main>
  );
}
