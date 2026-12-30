import type { CvAnalysisResponse, CvSuggestions } from "@/schemas/cv-analysis";
import { getAnthropicClient } from "@/server/ai/anthropic";
import { extractCv, type CvExtraction } from "@/server/ai/cv-extractor";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { audit } from "@/server/services/audit";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";
import { readObjectBytes } from "@/server/storage";

const MAX_SKILLS = 40;
const MAX_LANGUAGES = 20;
const MAX_RECORDS = 30;

type Named = { id: string; nameFr: string; nameEn: string };

export type CvMatchingReferentials = {
  domains: { id: string; code: string }[];
  skills: Named[];
  languages: { id: string; code: string }[];
  countries: { id: string; iso2: string }[];
  cities: (Named & { countryId: string })[];
};

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
/** Numéros internationaux seulement : un montant en FCFA ressemble à un numéro local. */
const INTERNATIONAL_PHONE_RE = /\+\d[\d\s().-]{7,}\d/g;

/** Texte sans coordonnées, borné à la limite du champ. Les retours à la ligne sont gardés. */
function clean(value: string, max: number): string {
  return value
    .replace(EMAIL_RE, "")
    .replace(INTERNATIONAL_PHONE_RE, "")
    .replace(/[^\S\n]+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

function cleanOrNull(value: string, max: number): string | null {
  return clean(value, max) || null;
}

/** Garde `AAAA`, `AAAA-MM` (et `AAAA-MM-JJ` si demandé). Le reste est écarté. */
function partialDate(value: string, withDay = false): string | null {
  const match = /^((?:19|20)\d{2})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(
    value.trim(),
  );
  if (!match) return null;
  const [, year, month, day] = match;
  return [year, month, withDay ? day : undefined].filter(Boolean).join("-");
}

/** Clé de comparaison sans accents ni casse. Garde + et # pour distinguer C, C++ et C#. */
function nameKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, "-")
    .replace(/^-|-$/g, "");
}

function findByName<T extends Named>(items: T[], name: string): T | undefined {
  const key = nameKey(name);
  if (!key) return undefined;
  return items.find((item) => nameKey(item.nameFr) === key || nameKey(item.nameEn) === key);
}

function matchSkills(names: string[], skills: Named[]): CvSuggestions["skills"] {
  const seen = new Set<string>();
  const result: CvSuggestions["skills"] = [];
  for (const raw of names) {
    const name = clean(raw, 80);
    if (!name) continue;
    const match = findByName(skills, name);
    const identity = match?.id ?? (nameKey(name) || name);
    if (seen.has(identity)) continue;
    seen.add(identity);
    result.push({ skillId: match?.id ?? null, name: match?.nameFr ?? name });
    if (result.length === MAX_SKILLS) break;
  }
  return result;
}

function matchPlace(
  extraction: CvExtraction,
  referentials: CvMatchingReferentials,
): { countryId: string | null; cityId: string | null } {
  const iso2 = extraction.countryIso2.trim().toUpperCase();
  const country = referentials.countries.find((c) => c.iso2 === iso2);
  // Pays cité mais hors référentiel : une ville homonyme serait fausse.
  if (iso2 && !country) return { countryId: null, cityId: null };
  const city = findByName(
    referentials.cities.filter((c) => !country || c.countryId === country.id),
    extraction.city,
  );
  return { countryId: country?.id ?? city?.countryId ?? null, cityId: city?.id ?? null };
}

/** Rattache l'extraction aux référentiels et l'aligne sur les limites du profil. */
export function toCvSuggestions(
  extraction: CvExtraction,
  referentials: CvMatchingReferentials,
): CvSuggestions {
  const years = extraction.yearsExperience;
  const domainCode = extraction.primaryDomainCode.trim();
  const languages = new Map<string, CvSuggestions["languages"][number]>();
  for (const item of extraction.languages) {
    const language = referentials.languages.find((l) => l.code === item.code.trim().toLowerCase());
    if (!language || languages.has(language.id)) continue;
    languages.set(language.id, {
      languageId: language.id,
      level: item.level === "UNKNOWN" ? null : item.level,
    });
  }

  return {
    firstName: cleanOrNull(extraction.firstName, 80),
    lastName: cleanOrNull(extraction.lastName, 80),
    headline: cleanOrNull(extraction.headline, 160),
    summary: cleanOrNull(extraction.summary, 5000),
    yearsExperience: years !== null && years >= 0 && years <= 60 ? Math.floor(years) : null,
    primaryDomainId: referentials.domains.find((d) => d.code === domainCode)?.id ?? null,
    ...matchPlace(extraction, referentials),
    skills: matchSkills(extraction.skills, referentials.skills),
    languages: [...languages.values()].slice(0, MAX_LANGUAGES),
    experiences: extraction.experiences
      .map((item) => ({
        title: clean(item.title, 160),
        company: clean(item.company, 160),
        location: cleanOrNull(item.location, 160),
        description: cleanOrNull(item.description, 5000),
        startMonth: partialDate(item.start),
        endMonth: item.isCurrent ? null : partialDate(item.end),
        isCurrent: item.isCurrent,
      }))
      .filter((item) => item.title || item.company)
      .slice(0, MAX_RECORDS),
    educations: extraction.educations
      .map((item) => ({
        school: clean(item.school, 160),
        degree: clean(item.degree, 160),
        field: cleanOrNull(item.field, 160),
        startMonth: partialDate(item.start),
        endMonth: partialDate(item.end),
      }))
      .filter((item) => item.school || item.degree)
      .slice(0, MAX_RECORDS),
    certifications: extraction.certifications
      .map((item) => ({
        name: clean(item.name, 160),
        issuer: clean(item.issuer, 160),
        issuedOn: partialDate(item.issuedOn, true),
        expiresOn: partialDate(item.expiresOn, true),
      }))
      .filter((item) => item.name)
      .slice(0, MAX_RECORDS),
  };
}

function hasContent(suggestions: CvSuggestions): boolean {
  return Boolean(
    suggestions.headline ||
    suggestions.summary ||
    suggestions.skills.length ||
    suggestions.experiences.length ||
    suggestions.educations.length,
  );
}

async function loadReferentials() {
  const named = { id: true, nameFr: true, nameEn: true } as const;
  const [domains, skills, languages, countries, cities] = await Promise.all([
    prisma.domain.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, nameFr: true },
    }),
    prisma.skill.findMany({ where: { isApproved: true }, select: named }),
    prisma.language.findMany({ select: { id: true, code: true, nameFr: true } }),
    prisma.country.findMany({ select: { id: true, iso2: true } }),
    prisma.city.findMany({ select: { ...named, countryId: true } }),
  ]);
  return { domains, skills, languages, countries, cities };
}

/**
 * Lit le CV courant avec Claude et renvoie des propositions.
 * Le profil n'est jamais modifié : le candidat valide chaque étape dans l'app.
 */
export async function analyzeCurrentCv(
  viewer: Viewer,
  ctx: { request?: Request; requestId?: string },
): Promise<CvAnalysisResponse> {
  const profile = await requireCandidateProfile(viewer);
  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV", isCurrent: true },
    select: { id: true, storageKey: true },
  });
  if (!cv) throw new NotFoundError("Aucun CV téléversé.");

  const client = getAnthropicClient();
  if (!client) return { status: "UNAVAILABLE", suggestions: null };

  const [pdf, referentials] = await Promise.all([
    readObjectBytes(cv.storageKey),
    loadReferentials(),
  ]);

  const entity = { type: "CandidateDocument", id: cv.id };
  const auditContext = { viewer, request: ctx.request, requestId: ctx.requestId };
  // L'accord est tracé avant l'envoi, même si l'analyse échoue ensuite.
  await audit(auditContext, "CV_AI_CONSENT_GIVEN", entity, { provider: "anthropic" });

  const result = await extractCv(client, pdf, referentials);
  let response: CvAnalysisResponse;
  if (result.status !== "READY") {
    response = { status: result.status, suggestions: null };
  } else {
    const suggestions = toCvSuggestions(result.extraction, referentials);
    response =
      result.extraction.isResume && hasContent(suggestions)
        ? { status: "READY", suggestions }
        : { status: "UNREADABLE", suggestions: null };
  }

  await audit(auditContext, "CV_ANALYZED", entity, {
    provider: "anthropic",
    status: response.status,
  });
  return response;
}
