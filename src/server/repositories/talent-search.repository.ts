/**
 * Recherche multicritère de talents (SQL paramétré).
 * docs/regles-metier.md §4 (visibilité) + §7 + CDC §7.2.
 */

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { ExperienceRange } from "@/server/services/matching.service";

export type TalentSearchFilters = {
  q?: string;
  domainId?: string;
  subDomainId?: string;
  skillIds?: string[];
  experienceRange?: ExperienceRange;
  countryId?: string;
  cityId?: string;
  mobility?: string[];
  availability?: string[];
  languageIds?: string[];
  opportunityTypes?: string[];
  hasCertification?: boolean;
  educationLevel?: string;
  sort?: "relevance" | "experience" | "availability";
  limit: number;
  offset: number;
};

export type TalentSearchRow = {
  id: string;
  yearsExperience: number;
  availability: string;
  primaryDomainId: string | null;
  countryId: string | null;
  cityId: string | null;
  tsRank: number;
};

export type TalentSearchFacet = {
  domainId: string | null;
  domainNameFr: string | null;
  count: number;
};

function experienceSql(range: ExperienceRange | undefined): Prisma.Sql {
  if (!range) return Prisma.empty;
  switch (range) {
    case "1-3":
      return Prisma.sql`AND cp."yearsExperience" BETWEEN 1 AND 3`;
    case "3-5":
      return Prisma.sql`AND cp."yearsExperience" BETWEEN 3 AND 5`;
    case "5-10":
      return Prisma.sql`AND cp."yearsExperience" BETWEEN 5 AND 10`;
    case "10+":
      return Prisma.sql`AND cp."yearsExperience" >= 10`;
    default:
      return Prisma.empty;
  }
}

function visibilitySql(organizationId: string): Prisma.Sql {
  return Prisma.sql`
    AND cp."isActive" = true
    AND cp."isSearchable" = true
    AND cp."moderationStatus" = 'APPROVED'
    AND u.status = 'ACTIVE'
    AND NOT EXISTS (
      SELECT 1 FROM "Block" b
      WHERE b."candidateId" = cp.id AND b."organizationId" = ${organizationId}
    )
  `;
}

function buildFilterSql(filters: TalentSearchFilters): Prisma.Sql {
  const parts: Prisma.Sql[] = [];

  if (filters.domainId) {
    parts.push(Prisma.sql`AND (
      cp."primaryDomainId" = ${filters.domainId}
      OR EXISTS (
        SELECT 1 FROM "CandidateSecondaryDomain" csd
        WHERE csd."candidateId" = cp.id AND csd."domainId" = ${filters.domainId}
      )
    )`);
  }

  if (filters.subDomainId) {
    parts.push(Prisma.sql`AND EXISTS (
      SELECT 1 FROM "CandidateSkill" cs
      JOIN "Skill" s ON s.id = cs."skillId"
      WHERE cs."candidateId" = cp.id AND s."subDomainId" = ${filters.subDomainId}
    )`);
  }

  if (filters.skillIds && filters.skillIds.length > 0) {
    parts.push(Prisma.sql`AND (
      SELECT COUNT(DISTINCT cs."skillId") FROM "CandidateSkill" cs
      WHERE cs."candidateId" = cp.id AND cs."skillId" IN (${Prisma.join(filters.skillIds)})
    ) = ${filters.skillIds.length}`);
  }

  parts.push(experienceSql(filters.experienceRange));

  if (filters.countryId) {
    parts.push(Prisma.sql`AND cp."countryId" = ${filters.countryId}`);
  }
  if (filters.cityId) {
    parts.push(Prisma.sql`AND cp."cityId" = ${filters.cityId}`);
  }

  if (filters.mobility && filters.mobility.length > 0) {
    parts.push(Prisma.sql`AND cp."mobilityScope"::text IN (${Prisma.join(filters.mobility)})`);
  }

  if (filters.availability && filters.availability.length > 0) {
    parts.push(Prisma.sql`AND cp."availability"::text IN (${Prisma.join(filters.availability)})`);
  }

  if (filters.languageIds && filters.languageIds.length > 0) {
    parts.push(Prisma.sql`AND (
      SELECT COUNT(DISTINCT cl."languageId") FROM "CandidateLanguage" cl
      WHERE cl."candidateId" = cp.id AND cl."languageId" IN (${Prisma.join(filters.languageIds)})
    ) = ${filters.languageIds.length}`);
  }

  if (filters.opportunityTypes && filters.opportunityTypes.length > 0) {
    parts.push(
      Prisma.sql`AND cp."opportunityTypes" && ARRAY[${Prisma.join(filters.opportunityTypes)}]::"OpportunityType"[]`,
    );
  }

  if (filters.hasCertification === true) {
    parts.push(Prisma.sql`AND EXISTS (
      SELECT 1 FROM "Certification" cert WHERE cert."candidateId" = cp.id
    )`);
  } else if (filters.hasCertification === false) {
    parts.push(Prisma.sql`AND NOT EXISTS (
      SELECT 1 FROM "Certification" cert WHERE cert."candidateId" = cp.id
    )`);
  }

  if (filters.educationLevel) {
    const pattern = `%${filters.educationLevel}%`;
    parts.push(Prisma.sql`AND EXISTS (
      SELECT 1 FROM "Education" ed
      WHERE ed."candidateId" = cp.id
        AND (
          unaccent(lower(ed.degree)) LIKE unaccent(lower(${pattern}))
          OR unaccent(lower(COALESCE(ed.field, ''))) LIKE unaccent(lower(${pattern}))
        )
    )`);
  }

  return parts.length > 0 ? Prisma.join(parts, " ") : Prisma.empty;
}

function orderSql(sort: TalentSearchFilters["sort"], hasQuery: boolean): Prisma.Sql {
  switch (sort) {
    case "experience":
      return Prisma.sql`ORDER BY cp."yearsExperience" DESC, cp.id ASC`;
    case "availability":
      return Prisma.sql`ORDER BY
        CASE cp."availability"::text
          WHEN 'IMMEDIATE' THEN 0
          WHEN 'NOTICE' THEN 1
          WHEN 'TO_DEFINE' THEN 2
          ELSE 3
        END ASC,
        cp.id ASC`;
    case "relevance":
    default:
      if (hasQuery) {
        return Prisma.sql`ORDER BY "tsRank" DESC, cp."yearsExperience" DESC, cp.id ASC`;
      }
      return Prisma.sql`ORDER BY cp."yearsExperience" DESC, cp.id ASC`;
  }
}

/**
 * Recherche paginée + total. Visibilité et blocage appliqués.
 */
export async function searchTalents(
  organizationId: string,
  filters: TalentSearchFilters,
): Promise<{ rows: TalentSearchRow[]; total: number }> {
  const q = filters.q?.trim() ?? "";
  const hasQuery = q.length > 0;
  const filterSql = buildFilterSql(filters);
  const visSql = visibilitySql(organizationId);

  const tsRankSelect = hasQuery
    ? Prisma.sql`ts_rank(cp."searchDocument", plainto_tsquery('french_unaccent', ${q})) AS "tsRank"`
    : Prisma.sql`0::float AS "tsRank"`;

  const textFilter = hasQuery
    ? Prisma.sql`AND (
        cp."searchDocument" @@ plainto_tsquery('french_unaccent', ${q})
        OR EXISTS (
          SELECT 1 FROM "CandidateSkill" cs
          JOIN "Skill" s ON s.id = cs."skillId"
          WHERE cs."candidateId" = cp.id
            AND (
              similarity(unaccent(lower(s."nameFr")), unaccent(lower(${q}))) > 0.2
              OR similarity(unaccent(lower(s."nameEn")), unaccent(lower(${q}))) > 0.2
            )
        )
        OR similarity(unaccent(lower(COALESCE(cp.headline, ''))), unaccent(lower(${q}))) > 0.2
      )`
    : Prisma.empty;

  const order = orderSql(filters.sort ?? "relevance", hasQuery);

  const rows = await prisma.$queryRaw<TalentSearchRow[]>`
    SELECT
      cp.id,
      cp."yearsExperience",
      cp."availability"::text AS availability,
      cp."primaryDomainId",
      cp."countryId",
      cp."cityId",
      ${tsRankSelect}
    FROM "CandidateProfile" cp
    JOIN "user" u ON u.id = cp."userId"
    WHERE true
      ${visSql}
      ${textFilter}
      ${filterSql}
    ${order}
    LIMIT ${filters.limit}
    OFFSET ${filters.offset}
  `;

  const totalRows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "CandidateProfile" cp
    JOIN "user" u ON u.id = cp."userId"
    WHERE true
      ${visSql}
      ${textFilter}
      ${filterSql}
  `;

  return {
    rows,
    total: Number(totalRows[0]?.count ?? BigInt(0)),
  };
}

/**
 * Facettes par domaine (onglets maquette 04), mêmes filtres hors domainId.
 */
export async function searchTalentFacets(
  organizationId: string,
  filters: Omit<TalentSearchFilters, "domainId" | "limit" | "offset" | "sort">,
): Promise<TalentSearchFacet[]> {
  const q = filters.q?.trim() ?? "";
  const hasQuery = q.length > 0;
  const filtersWithoutDomain: TalentSearchFilters = {
    ...filters,
    domainId: undefined,
    limit: 0,
    offset: 0,
  };
  const filterSql = buildFilterSql(filtersWithoutDomain);
  const visSql = visibilitySql(organizationId);

  const textFilter = hasQuery
    ? Prisma.sql`AND (
        cp."searchDocument" @@ plainto_tsquery('french_unaccent', ${q})
        OR EXISTS (
          SELECT 1 FROM "CandidateSkill" cs
          JOIN "Skill" s ON s.id = cs."skillId"
          WHERE cs."candidateId" = cp.id
            AND (
              similarity(unaccent(lower(s."nameFr")), unaccent(lower(${q}))) > 0.2
              OR similarity(unaccent(lower(s."nameEn")), unaccent(lower(${q}))) > 0.2
            )
        )
        OR similarity(unaccent(lower(COALESCE(cp.headline, ''))), unaccent(lower(${q}))) > 0.2
      )`
    : Prisma.empty;

  const rows = await prisma.$queryRaw<
    Array<{ domainId: string | null; domainNameFr: string | null; count: bigint }>
  >`
    SELECT
      cp."primaryDomainId" AS "domainId",
      d."nameFr" AS "domainNameFr",
      COUNT(*)::bigint AS count
    FROM "CandidateProfile" cp
    JOIN "user" u ON u.id = cp."userId"
    LEFT JOIN "Domain" d ON d.id = cp."primaryDomainId"
    WHERE true
      ${visSql}
      ${textFilter}
      ${filterSql}
    GROUP BY cp."primaryDomainId", d."nameFr"
    ORDER BY count DESC, d."nameFr" ASC NULLS LAST
  `;

  return rows.map((r) => ({
    domainId: r.domainId,
    domainNameFr: r.domainNameFr,
    count: Number(r.count),
  }));
}
