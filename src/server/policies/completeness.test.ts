import { describe, expect, it } from "vitest";

import { computeCompleteness, topCompletenessHint, type CompletenessInput } from "./completeness";

const empty: CompletenessInput = {
  hasPhoto: false,
  hasHeadline: false,
  hasPrimaryDomain: false,
  summaryLength: 0,
  skillsCount: 0,
  experiencesCount: 0,
  educationsCount: 0,
  certificationsCount: 0,
  languagesCount: 0,
  hasCv: false,
  hasCountry: false,
  hasCity: false,
  hasMobilityScope: false,
  availabilityDefined: false,
};

const full: CompletenessInput = {
  hasPhoto: true,
  hasHeadline: true,
  hasPrimaryDomain: true,
  summaryLength: 200,
  skillsCount: 3,
  experiencesCount: 1,
  educationsCount: 1,
  certificationsCount: 1,
  languagesCount: 1,
  hasCv: true,
  hasCountry: true,
  hasCity: true,
  hasMobilityScope: true,
  availabilityDefined: true,
};

describe("computeCompleteness", () => {
  it("retourne 0 et tous les blocs manquants pour un profil vide", () => {
    const result = computeCompleteness(empty);
    expect(result.score).toBe(0);
    expect(result.missing).toHaveLength(10);
    expect(result.missing.reduce((s, m) => s + m.weight, 0)).toBe(100);
  });

  it("retourne 100 sans manques pour un profil complet", () => {
    const result = computeCompleteness(full);
    expect(result.score).toBe(100);
    expect(result.missing).toEqual([]);
    expect(topCompletenessHint(result)).toBeNull();
  });

  it("compte headline+domaine uniquement si les deux sont présents", () => {
    const onlyHeadline = computeCompleteness({
      ...empty,
      hasHeadline: true,
    });
    expect(onlyHeadline.score).toBe(0);
    expect(onlyHeadline.missing.some((m) => m.block === "headline_domain")).toBe(true);

    const both = computeCompleteness({
      ...empty,
      hasHeadline: true,
      hasPrimaryDomain: true,
    });
    expect(both.score).toBe(10);
  });

  it("exige un résumé ≥ 150 caractères", () => {
    const short = computeCompleteness({ ...empty, summaryLength: 149 });
    expect(short.score).toBe(0);
    const ok = computeCompleteness({ ...empty, summaryLength: 150 });
    expect(ok.score).toBe(10);
  });

  it("exige ≥ 3 compétences", () => {
    expect(computeCompleteness({ ...empty, skillsCount: 2 }).score).toBe(0);
    expect(computeCompleteness({ ...empty, skillsCount: 3 }).score).toBe(10);
  });

  it("applique les poids expérience 15 et CV 15", () => {
    const result = computeCompleteness({
      ...empty,
      experiencesCount: 1,
      hasCv: true,
    });
    expect(result.score).toBe(30);
  });

  it("trie les manques par poids décroissant (conseil maquette 02)", () => {
    // Manque expérience (15), CV (15), certification (5)… — expérience et CV avant certification
    const result = computeCompleteness({
      ...full,
      experiencesCount: 0,
      hasCv: false,
      certificationsCount: 0,
    });
    expect(result.score).toBe(100 - 15 - 15 - 5);
    expect(result.missing[0]?.block).toBe("cv"); // cv avant experience (ordre alpha à poids égal? weight equal - localeCompare)
    // weight 15 for both cv and experience — sorted by weight then block name
    expect(result.missing.map((m) => m.block).slice(0, 2)).toEqual(["cv", "experience"]);
    expect(topCompletenessHint(result)).toBe("Téléversez votre CV au format PDF.");
  });

  it("conseille la certification quand c'est le seul manque", () => {
    const result = computeCompleteness({
      ...full,
      certificationsCount: 0,
    });
    expect(result.score).toBe(95);
    expect(result.missing).toHaveLength(1);
    expect(result.missing[0]?.block).toBe("certification");
    expect(topCompletenessHint(result)).toBe(
      "Ajoutez une certification récente pour atteindre 100 %.",
    );
  });

  it("exige localisation + mobilité + disponibilité ensemble", () => {
    const partial = computeCompleteness({
      ...empty,
      hasCountry: true,
      hasCity: true,
      hasMobilityScope: true,
      availabilityDefined: false,
    });
    expect(partial.score).toBe(0);

    const ok = computeCompleteness({
      ...empty,
      hasCountry: true,
      hasCity: true,
      hasMobilityScope: true,
      availabilityDefined: true,
    });
    expect(ok.score).toBe(10);
  });

  it("somme des poids des blocs = 100", () => {
    const result = computeCompleteness(empty);
    expect(result.missing.reduce((s, m) => s + m.weight, 0)).toBe(100);
  });
});
