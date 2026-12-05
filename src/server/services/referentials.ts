import { createHash } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";

type LabeledEnum = {
  code: string;
  labelFr: string;
  labelEn: string;
};

function labeled(entries: Array<[string, string, string]>): LabeledEnum[] {
  return entries.map(([code, labelFr, labelEn]) => ({ code, labelFr, labelEn }));
}

const ENUMS = {
  availability: labeled([
    ["IMMEDIATE", "Disponible immédiatement", "Available immediately"],
    ["NOTICE", "Sous préavis", "With notice"],
    ["UNAVAILABLE", "Indisponible", "Unavailable"],
    ["TO_DEFINE", "À préciser", "To be defined"],
  ]),
  mobilityScope: labeled([
    ["LOCAL", "Locale", "Local"],
    ["NATIONAL", "Nationale", "National"],
    ["AFRICA", "Afrique (CEMAC / UEMOA)", "Africa (CEMAC / UEMOA)"],
    ["INTERNATIONAL", "Internationale", "International"],
  ]),
  opportunityType: labeled([
    ["EMPLOYMENT", "Emploi", "Employment"],
    ["MISSION", "Mission", "Mission"],
    ["CONSULTING", "Conseil", "Consulting"],
    ["PROJECT", "Projet", "Project"],
    ["FREELANCE", "Freelance", "Freelance"],
    ["PARTNERSHIP", "Partenariat", "Partnership"],
  ]),
  languageLevel: labeled([
    ["BASIC", "Notions", "Basic"],
    ["INTERMEDIATE", "Intermédiaire", "Intermediate"],
    ["FLUENT", "Courant", "Fluent"],
    ["NATIVE", "Langue maternelle", "Native"],
  ]),
  applicationStatusCandidate: labeled([
    ["SUBMITTED", "Reçue", "Received"],
    ["IN_REVIEW", "En examen", "Under review"],
    ["SHORTLISTED", "En examen", "Under review"],
    ["INTERVIEW", "Entretien proposé", "Interview proposed"],
    ["OFFER", "Proposition reçue", "Offer received"],
    ["REJECTED", "Non retenue", "Not selected"],
    ["HIRED", "Recrutée", "Hired"],
    ["WITHDRAWN", "Retirée", "Withdrawn"],
  ]),
  reportReason: labeled([
    ["SPAM", "Spam", "Spam"],
    ["HARASSMENT", "Harcèlement", "Harassment"],
    ["FAKE_PROFILE", "Faux profil", "Fake profile"],
    ["INAPPROPRIATE_CONTENT", "Contenu inapproprié", "Inappropriate content"],
    ["SCAM", "Arnaque", "Scam"],
    ["OTHER", "Autre", "Other"],
  ]),
  cvVisibility: labeled([
    ["HIDDEN", "Masqué", "Hidden"],
    ["PREMIUM_RECRUITERS", "Recruteurs Premium", "Premium recruiters"],
    ["ON_ACCEPTED_CONTACT", "Après contact accepté", "After accepted contact"],
  ]),
} as const;

export async function getReferentials() {
  const [domains, countries, languages] = await Promise.all([
    prisma.domain.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        code: true,
        nameFr: true,
        nameEn: true,
        sortOrder: true,
        subDomains: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            code: true,
            nameFr: true,
            nameEn: true,
            sortOrder: true,
          },
        },
      },
    }),
    prisma.country.findMany({
      orderBy: { nameFr: "asc" },
      select: {
        id: true,
        iso2: true,
        nameFr: true,
        nameEn: true,
        currency: true,
        zone: true,
        phonePrefix: true,
        cities: {
          orderBy: { nameFr: "asc" },
          select: { id: true, nameFr: true, nameEn: true },
        },
      },
    }),
    prisma.language.findMany({
      orderBy: { nameFr: "asc" },
      select: { id: true, code: true, nameFr: true, nameEn: true },
    }),
  ]);

  return {
    domains,
    countries,
    languages,
    enums: ENUMS,
  };
}

export function etagForPayload(payload: unknown): string {
  const hash = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  return `"${hash}"`;
}

export async function searchSkills(input: { query?: string; domainId?: string }) {
  const q = input.query?.trim() ?? "";
  const limit = 20;
  const like = `%${q}%`;

  if (!q) {
    return prisma.skill.findMany({
      where: {
        isApproved: true,
        ...(input.domainId ? { subDomain: { domainId: input.domainId } } : {}),
      },
      orderBy: [{ isApproved: "desc" }, { nameFr: "asc" }],
      take: limit,
      select: {
        id: true,
        slug: true,
        nameFr: true,
        nameEn: true,
        isApproved: true,
        subDomainId: true,
      },
    });
  }

  const domainFilter = input.domainId
    ? Prisma.sql`AND sd."domainId" = ${input.domainId}`
    : Prisma.empty;

  return prisma.$queryRaw<
    Array<{
      id: string;
      slug: string;
      nameFr: string;
      nameEn: string;
      isApproved: boolean;
      subDomainId: string | null;
    }>
  >`
    SELECT s.id, s.slug, s."nameFr", s."nameEn", s."isApproved", s."subDomainId"
    FROM "Skill" s
    LEFT JOIN "SubDomain" sd ON sd.id = s."subDomainId"
    WHERE (
      similarity(unaccent(lower(s."nameFr")), unaccent(lower(${q}))) > 0.15
      OR s."nameFr" ILIKE ${like}
      OR s."nameEn" ILIKE ${like}
    )
    ${domainFilter}
    ORDER BY s."isApproved" DESC,
      GREATEST(
        similarity(unaccent(lower(s."nameFr")), unaccent(lower(${q}))),
        similarity(unaccent(lower(s."nameEn")), unaccent(lower(${q})))
      ) DESC,
      s."nameFr" ASC
    LIMIT ${limit}
  `;
}
