import { describe, expect, it } from "vitest";

import {
  DEFAULT_MATCHING_WEIGHTS,
  scoreCandidate,
  type MatchingCandidate,
  type MatchingCriteria,
} from "./matching.service";

const baseCandidate: MatchingCandidate = {
  primaryDomainId: "dom-ia",
  secondaryDomainIds: ["dom-cyber"],
  skillIds: ["sk-python", "sk-sql", "sk-spark"],
  yearsExperience: 6,
  countryId: "cm",
  cityId: "douala",
  mobilityCountryIds: ["ga"],
  mobilityScope: "AFRICA",
  availability: "IMMEDIATE",
  languageIds: ["fr", "en"],
};

describe("scoreCandidate", () => {
  it.each([
    {
      name: "domaine principal = poids plein",
      criteria: { domainId: "dom-ia" } satisfies MatchingCriteria,
      expectScoreAtLeast: 25,
      expectReason: "Domaine principal identique",
    },
    {
      name: "domaine secondaire = ~12",
      criteria: { domainId: "dom-cyber" } satisfies MatchingCriteria,
      expectScoreAtLeast: 12,
      expectReason: "Domaine secondaire correspondant",
    },
    {
      name: "compétences 2/3",
      criteria: {
        skillIds: ["sk-python", "sk-sql", "sk-missing"],
      } satisfies MatchingCriteria,
      expectScoreAtLeast: 20,
      expectReason: "2/3 compétences",
    },
    {
      name: "expérience dans la fourchette 5-10",
      criteria: { experienceRange: "5-10" } satisfies MatchingCriteria,
      expectScoreAtLeast: 15,
      expectReason: "Expérience dans la fourchette",
    },
    {
      name: "même ville",
      criteria: { cityId: "douala", countryId: "cm" } satisfies MatchingCriteria,
      expectScoreAtLeast: 15,
      expectReason: "Même ville",
    },
    {
      name: "pays dans mobilité",
      criteria: { countryId: "ga" } satisfies MatchingCriteria,
      expectScoreAtLeast: 8,
      expectReason: "Pays dans la mobilité",
    },
    {
      name: "disponibilité immédiate",
      criteria: { availability: ["IMMEDIATE"] } satisfies MatchingCriteria,
      expectScoreAtLeast: 10,
      expectReason: "Disponible immédiatement",
    },
    {
      name: "langues requises",
      criteria: { languageIds: ["fr", "en"] } satisfies MatchingCriteria,
      expectScoreAtLeast: 5,
      expectReason: "Langues requises présentes",
    },
  ])("$name", ({ criteria, expectScoreAtLeast, expectReason }) => {
    const result = scoreCandidate(baseCandidate, criteria, DEFAULT_MATCHING_WEIGHTS);
    expect(result.score).toBeGreaterThanOrEqual(expectScoreAtLeast);
    expect(result.reasons).toContain(expectReason);
  });

  it("plafonne à mandatoryCap si critère obligatoire non satisfait", () => {
    const result = scoreCandidate(
      baseCandidate,
      {
        domainId: "autre",
        mandatory: ["domain"],
      },
      DEFAULT_MATCHING_WEIGHTS,
    );
    expect(result.score).toBeLessThanOrEqual(DEFAULT_MATCHING_WEIGHTS.mandatoryCap);
    expect(result.reasons.some((r) => r.includes("obligatoire"))).toBe(true);
  });

  it("score élevé pour profil parfaitement aligné", () => {
    const result = scoreCandidate(
      baseCandidate,
      {
        domainId: "dom-ia",
        skillIds: ["sk-python", "sk-sql", "sk-spark"],
        experienceRange: "5-10",
        cityId: "douala",
        countryId: "cm",
        availability: ["IMMEDIATE"],
        languageIds: ["fr", "en"],
      },
      DEFAULT_MATCHING_WEIGHTS,
    );
    expect(result.score).toBe(100);
  });

  it("expérience proche (écart d'une tranche)", () => {
    const junior: MatchingCandidate = { ...baseCandidate, yearsExperience: 2 };
    const result = scoreCandidate(junior, { experienceRange: "3-5" }, DEFAULT_MATCHING_WEIGHTS);
    expect(result.reasons).toContain("Expérience proche de la fourchette");
    expect(result.score).toBeGreaterThanOrEqual(7);
  });
});
