import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { formatDateDouala } from "@/lib/format";
import { NotFoundError } from "@/server/http/errors";
import { getOfferForViewer } from "@/server/services/candidate-offers.service";

/** Route dynamique : validation instantanée reportée (Cache Components). */
export const instant = false;

type PageProps = {
  params: Promise<{ id: string }>;
};

async function loadOffer(id: string) {
  try {
    return await getOfferForViewer(null, id);
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const offer = await loadOffer(id);
  const tMeta = await getTranslations("Meta");
  if (!offer) {
    return { title: tMeta("siteName") };
  }
  const description = offer.description.slice(0, 160);
  return {
    title: offer.title,
    description,
    openGraph: {
      title: offer.title,
      description,
      siteName: tMeta("siteName"),
      type: "website",
    },
  };
}

export default async function OfferDetailPage({ params }: PageProps) {
  const t = await getTranslations("Offers");
  const { id } = await params;
  const offer = await loadOffer(id);
  if (!offer) notFound();

  const place = [offer.cityNameFr, offer.countryNameFr].filter(Boolean).join(", ");
  const experience =
    offer.experienceMax != null
      ? `${offer.experienceMin}–${offer.experienceMax} ans`
      : `${offer.experienceMin}+ ans`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: offer.title,
    description: offer.description,
    datePosted: offer.publishedAt ?? undefined,
    validThrough: offer.deadline ?? undefined,
    hiringOrganization: {
      "@type": "Organization",
      name: offer.organizationName,
    },
    jobLocation: place
      ? {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: offer.cityNameFr ?? undefined,
            addressCountry: offer.countryNameFr ?? undefined,
          },
        }
      : undefined,
    employmentType: offer.opportunityType,
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Button variant="ghost" className="mb-6 -ml-2" asChild>
        <Link href="/offres">{t("back")}</Link>
      </Button>

      <h1 className="font-heading text-on-surface text-3xl font-bold">{offer.title}</h1>

      <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-on-surface-variant">{t("organization")}</dt>
          <dd className="text-on-surface font-medium">
            {offer.organizationName}
            {offer.organizationVerified ? (
              <span className="text-tertiary ml-2">Vérifié</span>
            ) : null}
          </dd>
        </div>
        {place ? (
          <div>
            <dt className="text-on-surface-variant">{t("location")}</dt>
            <dd className="text-on-surface font-medium">{place}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-on-surface-variant">{t("experience")}</dt>
          <dd className="text-on-surface font-medium">{experience}</dd>
        </div>
        {offer.domainNameFr ? (
          <div>
            <dt className="text-on-surface-variant">Domaine</dt>
            <dd className="text-on-surface font-medium">{offer.domainNameFr}</dd>
          </div>
        ) : null}
        {offer.publishedAt ? (
          <div className="sm:col-span-2">
            <dt className="sr-only">Publication</dt>
            <dd className="text-on-surface-variant">
              {t("publishedAt", { date: formatDateDouala(offer.publishedAt) })}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="text-on-surface mt-8 whitespace-pre-wrap">{offer.description}</div>

      {offer.skills.length > 0 ? (
        <div className="mt-8">
          <h2 className="font-heading text-on-surface text-lg font-semibold">Compétences</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {offer.skills.map((s) => (
              <li
                key={s.skillId}
                className="bg-surface-container text-on-surface-variant rounded-full px-3 py-1 text-sm"
              >
                {s.nameFr}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-10">
        <Button size="lg" asChild>
          <Link href={`/connexion?next=${encodeURIComponent(`/offres/${offer.id}`)}`}>
            {t("applySignIn")}
          </Link>
        </Button>
      </div>
    </main>
  );
}
