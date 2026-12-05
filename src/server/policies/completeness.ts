/**
 * Calcul de complétude du profil candidat — docs/regles-metier.md §6.
 * Fonction pure, testée à 100 %.
 */

export type CompletenessBlock =
  | "photo"
  | "headline_domain"
  | "summary"
  | "skills"
  | "experience"
  | "education"
  | "certification"
  | "languages"
  | "cv"
  | "location_mobility_availability";

export type CompletenessInput = {
  hasPhoto: boolean;
  hasHeadline: boolean;
  hasPrimaryDomain: boolean;
  summaryLength: number;
  skillsCount: number;
  experiencesCount: number;
  educationsCount: number;
  certificationsCount: number;
  languagesCount: number;
  hasCv: boolean;
  hasCountry: boolean;
  hasCity: boolean;
  hasMobilityScope: boolean;
  availabilityDefined: boolean;
};

export type CompletenessMissing = {
  block: CompletenessBlock;
  weight: number;
  hintFr: string;
};

export type CompletenessResult = {
  score: number;
  missing: CompletenessMissing[];
};

const BLOCKS: Array<{
  block: CompletenessBlock;
  weight: number;
  hintFr: string;
  isComplete: (input: CompletenessInput) => boolean;
}> = [
  {
    block: "photo",
    weight: 10,
    hintFr: "Ajoutez une photo professionnelle pour gagner en crédibilité.",
    isComplete: (i) => i.hasPhoto,
  },
  {
    block: "headline_domain",
    weight: 10,
    hintFr: "Renseignez votre titre professionnel et votre domaine principal.",
    isComplete: (i) => i.hasHeadline && i.hasPrimaryDomain,
  },
  {
    block: "summary",
    weight: 10,
    hintFr: "Rédigez un résumé d'au moins 150 caractères.",
    isComplete: (i) => i.summaryLength >= 150,
  },
  {
    block: "skills",
    weight: 10,
    hintFr: "Ajoutez au moins 3 compétences.",
    isComplete: (i) => i.skillsCount >= 3,
  },
  {
    block: "experience",
    weight: 15,
    hintFr: "Ajoutez au moins une expérience professionnelle.",
    isComplete: (i) => i.experiencesCount >= 1,
  },
  {
    block: "education",
    weight: 10,
    hintFr: "Ajoutez au moins une formation.",
    isComplete: (i) => i.educationsCount >= 1,
  },
  {
    block: "certification",
    weight: 5,
    hintFr: "Ajoutez une certification récente pour atteindre 100 %.",
    isComplete: (i) => i.certificationsCount >= 1,
  },
  {
    block: "languages",
    weight: 5,
    hintFr: "Indiquez au moins une langue.",
    isComplete: (i) => i.languagesCount >= 1,
  },
  {
    block: "cv",
    weight: 15,
    hintFr: "Téléversez votre CV au format PDF.",
    isComplete: (i) => i.hasCv,
  },
  {
    block: "location_mobility_availability",
    weight: 10,
    hintFr: "Complétez localisation, mobilité et disponibilité.",
    isComplete: (i) => i.hasCountry && i.hasCity && i.hasMobilityScope && i.availabilityDefined,
  },
];

export function computeCompleteness(input: CompletenessInput): CompletenessResult {
  let score = 0;
  const missing: CompletenessMissing[] = [];

  for (const block of BLOCKS) {
    if (block.isComplete(input)) {
      score += block.weight;
    } else {
      missing.push({
        block: block.block,
        weight: block.weight,
        hintFr: block.hintFr,
      });
    }
  }

  missing.sort((a, b) => b.weight - a.weight || a.block.localeCompare(b.block));

  return { score, missing };
}

/** Conseil affiché sur l'accueil (maquette 02) : hint du bloc manquant le plus lourd. */
export function topCompletenessHint(result: CompletenessResult): string | null {
  return result.missing[0]?.hintFr ?? null;
}
