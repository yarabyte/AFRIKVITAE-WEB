import { describe, expect, it } from "vitest";

import type { TalentCard, TalentFull, TalentLimited } from "@/schemas/talent";
import type { Entitlements } from "@/server/policies/entitlements-types";
import {
  canDownloadCandidateCv,
  projectCandidate,
  type ProjectableCandidate,
} from "@/server/policies/project-candidate";

const premiumEntitlements: Entitlements = {
  planCode: "RECRUITER_SME",
  planName: "Recruteur PME",
  status: "ACTIVE",
  periodEnd: null,
  features: {
    ADVANCED_FILTERS: true,
    CV_DOWNLOAD: true,
    MESSAGING: true,
  },
  quotas: {},
};

const discoveryEntitlements: Entitlements = {
  planCode: "RECRUITER_DISCOVERY",
  planName: "Découverte",
  status: "ACTIVE",
  periodEnd: null,
  features: {
    ADVANCED_FILTERS: false,
    CV_DOWNLOAD: false,
    MESSAGING: false,
  },
  quotas: {},
};

function baseCandidate(overrides: Partial<ProjectableCandidate> = {}): ProjectableCandidate {
  return {
    id: "cand_1",
    firstName: "Amina",
    lastName: "Ngono",
    headline: "Data Scientist",
    photoKey: "photo/u1/x.jpg",
    yearsExperience: 5,
    summary: "Résumé professionnel détaillé.",
    availability: "IMMEDIATE",
    mobilityScope: "NATIONAL",
    opportunityTypes: ["EMPLOYMENT", "MISSION"],
    hideExactCity: false,
    cvVisibility: "PREMIUM_RECRUITERS",
    primaryDomain: { id: "d1", nameFr: "IA & Data", nameEn: "AI & Data" },
    country: { nameFr: "Cameroun", iso2: "CM" },
    city: { nameFr: "Douala" },
    skills: [
      {
        skillId: "s1",
        isTop: true,
        sortOrder: 0,
        skill: { id: "s1", nameFr: "Python", nameEn: "Python" },
      },
      {
        skillId: "s2",
        isTop: false,
        sortOrder: 1,
        skill: { id: "s2", nameFr: "SQL", nameEn: "SQL" },
      },
      {
        skillId: "s3",
        isTop: false,
        sortOrder: 2,
        skill: { id: "s3", nameFr: "Spark", nameEn: "Spark" },
      },
      {
        skillId: "s4",
        isTop: false,
        sortOrder: 3,
        skill: { id: "s4", nameFr: "ML", nameEn: "ML" },
      },
    ],
    experiences: [
      {
        id: "e1",
        title: "Data Scientist",
        company: "Acme",
        location: "Douala",
        description: "Modèles ML",
        startDate: new Date("2020-01-01"),
        endDate: null,
        isCurrent: true,
      },
    ],
    educations: [
      {
        id: "ed1",
        school: "ENSPY",
        degree: "Master",
        field: "Info",
        description: "Parcours data",
        startDate: new Date("2015-01-01"),
        endDate: new Date("2017-01-01"),
      },
    ],
    certifications: [
      {
        id: "c1",
        name: "AWS ML",
        issuer: "Amazon",
        issuedAt: new Date("2022-01-01"),
        expiresAt: null,
        credentialUrl: "https://example.com/cert",
      },
    ],
    languages: [
      {
        languageId: "l1",
        level: "NATIVE",
        language: { id: "l1", nameFr: "Français", nameEn: "French" },
      },
    ],
    documents: [{ kind: "CV", isCurrent: true }],
    ...overrides,
  };
}

function assertNoPii(value: unknown): void {
  const walk = (node: unknown): void => {
    if (node === null || node === undefined) return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        expect(k === "email" || k === "phone").toBe(false);
        walk(v);
      }
    }
  };
  walk(value);
}

describe("projectCandidate", () => {
  it("CARD : champs de base, 3 compétences max, pas de résumé", () => {
    const card = projectCandidate(baseCandidate(), {
      level: "CARD",
      photoUrl: "https://cdn/photo.jpg",
      matchScore: 82,
      matchReasons: ["Domaine principal identique"],
    }) as TalentCard;
    expect(card.level).toBe("CARD");
    expect(card.firstName).toBe("Amina");
    expect(card.lastName).toBe("Ngono");
    expect(card.photoUrl).toBe("https://cdn/photo.jpg");
    expect(card.headline).toBe("Data Scientist");
    expect(card.primaryDomain?.nameFr).toBe("IA & Data");
    expect(card.yearsExperience).toBe(5);
    expect(card.location.cityNameFr).toBe("Douala");
    expect(card.location.countryNameFr).toBe("Cameroun");
    expect(card.availability).toBe("IMMEDIATE");
    expect(card.matchScore).toBe(82);
    expect(card.matchReasons).toEqual(["Domaine principal identique"]);
    expect(card.skills).toHaveLength(3);
    expect(card).not.toHaveProperty("summary");
    expect(card).not.toHaveProperty("experiences");
    assertNoPii(card);
  });

  it("CARD : hideExactCity masque la ville", () => {
    const card = projectCandidate(baseCandidate({ hideExactCity: true }), {
      level: "CARD",
    }) as TalentCard;
    expect(card.location.cityNameFr).toBeNull();
    expect(card.location.countryNameFr).toBe("Cameroun");
    expect(card.location.hideExactCity).toBe(true);
  });

  it("LIMITED : résumé, toutes compétences, expériences titres seulement", () => {
    const limited = projectCandidate(baseCandidate(), {
      level: "LIMITED",
      viewerEntitlements: discoveryEntitlements,
    }) as TalentLimited;
    expect(limited.level).toBe("LIMITED");
    expect(limited.summary).toBe("Résumé professionnel détaillé.");
    expect(limited.skills).toHaveLength(4);
    expect(limited.languages).toHaveLength(1);
    expect(limited.mobilityScope).toBe("NATIONAL");
    expect(limited.opportunityTypes).toContain("EMPLOYMENT");
    expect(limited.experiences[0]).toEqual({
      id: "e1",
      title: "Data Scientist",
      company: "Acme",
    });
    expect(limited.experiences[0]).not.toHaveProperty("description");
    expect(limited.educations[0]).toEqual({
      id: "ed1",
      school: "ENSPY",
      degree: "Master",
    });
    expect(limited.certifications[0]).toEqual({
      id: "c1",
      name: "AWS ML",
      issuer: "Amazon",
    });
    expect(limited.hasCv).toBe(false);
    assertNoPii(limited);
  });

  it("FULL : expériences et formations complètes + hasCv si autorisé", () => {
    const full = projectCandidate(baseCandidate(), {
      level: "FULL",
      viewerEntitlements: premiumEntitlements,
    }) as TalentFull;
    expect(full.level).toBe("FULL");
    expect(full.experiences[0]?.description).toBe("Modèles ML");
    expect(full.experiences[0]?.location).toBe("Douala");
    expect(full.educations[0]?.field).toBe("Info");
    expect(full.certifications[0]?.credentialUrl).toBe("https://example.com/cert");
    expect(full.hasCv).toBe(true);
    expect(full.cvVisibility).toBe("PREMIUM_RECRUITERS");
    assertNoPii(full);
  });

  it("FULL + cvVisibility HIDDEN → hasCv false", () => {
    const full = projectCandidate(baseCandidate({ cvVisibility: "HIDDEN" }), {
      level: "FULL",
      viewerEntitlements: premiumEntitlements,
    }) as TalentFull;
    expect(full.hasCv).toBe(false);
  });

  it("FULL + ON_ACCEPTED_CONTACT sans acceptation → hasCv false", () => {
    const full = projectCandidate(baseCandidate({ cvVisibility: "ON_ACCEPTED_CONTACT" }), {
      level: "FULL",
      viewerEntitlements: premiumEntitlements,
      hasAcceptedContact: false,
    }) as TalentFull;
    expect(full.hasCv).toBe(false);
  });

  it("FULL + ON_ACCEPTED_CONTACT avec acceptation → hasCv true", () => {
    const full = projectCandidate(baseCandidate({ cvVisibility: "ON_ACCEPTED_CONTACT" }), {
      level: "FULL",
      viewerEntitlements: premiumEntitlements,
      hasAcceptedContact: true,
    }) as TalentFull;
    expect(full.hasCv).toBe(true);
  });

  it("FULL sans feature CV_DOWNLOAD → hasCv false", () => {
    const full = projectCandidate(baseCandidate(), {
      level: "FULL",
      viewerEntitlements: discoveryEntitlements,
    }) as TalentFull;
    expect(full.hasCv).toBe(false);
  });

  it("FULL sans document CV → hasCv false", () => {
    const full = projectCandidate(baseCandidate({ documents: [] }), {
      level: "FULL",
      viewerEntitlements: premiumEntitlements,
    }) as TalentFull;
    expect(full.hasCv).toBe(false);
  });
});

describe("canDownloadCandidateCv", () => {
  it.each([
    {
      name: "premium + PREMIUM_RECRUITERS",
      cvVisibility: "PREMIUM_RECRUITERS" as const,
      entitlements: premiumEntitlements,
      accepted: false,
      expected: true,
    },
    {
      name: "discovery refuse",
      cvVisibility: "PREMIUM_RECRUITERS" as const,
      entitlements: discoveryEntitlements,
      accepted: false,
      expected: false,
    },
    {
      name: "HIDDEN refuse",
      cvVisibility: "HIDDEN" as const,
      entitlements: premiumEntitlements,
      accepted: true,
      expected: false,
    },
    {
      name: "ON_ACCEPTED_CONTACT sans acceptation",
      cvVisibility: "ON_ACCEPTED_CONTACT" as const,
      entitlements: premiumEntitlements,
      accepted: false,
      expected: false,
    },
    {
      name: "ON_ACCEPTED_CONTACT avec acceptation",
      cvVisibility: "ON_ACCEPTED_CONTACT" as const,
      entitlements: premiumEntitlements,
      accepted: true,
      expected: true,
    },
  ])("$name", ({ cvVisibility, entitlements, accepted, expected }) => {
    expect(
      canDownloadCandidateCv({ cvVisibility, hasCurrentCv: true }, entitlements, accepted),
    ).toBe(expected);
  });
});
