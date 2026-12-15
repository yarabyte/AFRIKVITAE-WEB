import { z } from "zod";

export const matchingWeightsSchema = z.object({
  domain: z.number().int().min(0).max(100),
  skills: z.number().int().min(0).max(100),
  experience: z.number().int().min(0).max(100),
  location: z.number().int().min(0).max(100),
  availability: z.number().int().min(0).max(100),
  languages: z.number().int().min(0).max(100),
  mandatoryCap: z.number().int().min(0).max(100),
});

export const billingLegalSchema = z.object({
  companyName: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  country: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  niu: z.string().trim().max(100).optional(),
  vatLabel: z.string().trim().max(100).optional(),
});

export const visibilityLimitedFieldsSchema = z.object({
  summary: z.boolean(),
  allSkills: z.boolean(),
  languages: z.boolean(),
  mobility: z.boolean(),
  experienceTitlesOnly: z.boolean(),
  educationTitlesOnly: z.boolean(),
  cv: z.boolean(),
});

export const adminSettingUpdateSchema = z.object({
  key: z.string().min(1).max(120),
  value: z.unknown(),
});

export type AdminSettingUpdateInput = z.infer<typeof adminSettingUpdateSchema>;

export type AdminSettingItem = {
  key: string;
  group: "matching" | "moderation" | "billing" | "privacy" | "visibility" | "offers" | "contact";
  labelFr: string;
  descriptionFr: string;
  kind: SettingFieldKind;
  unit?: string;
  min?: number;
  max?: number;
  value: unknown;
  updatedAt: string | null;
  updatedByName: string | null;
};

export type SettingFieldKind =
  | "boolean"
  | "number"
  | "string-list"
  | "matching-weights"
  | "billing-legal"
  | "visibility-limited";

export type SettingCatalogEntry = {
  key: string;
  group: "matching" | "moderation" | "billing" | "privacy" | "visibility" | "offers" | "contact";
  labelFr: string;
  descriptionFr: string;
  kind: SettingFieldKind;
  unit?: string;
  min?: number;
  max?: number;
};

export const SETTINGS_CATALOG: SettingCatalogEntry[] = [
  {
    key: "matching.weights",
    group: "matching",
    labelFr: "Pondérations du matching",
    descriptionFr: "Poids utilisés pour le score de pertinence (sur 100).",
    kind: "matching-weights",
  },
  {
    key: "moderation.candidateAutoApprove",
    group: "moderation",
    labelFr: "Approbation automatique des profils",
    descriptionFr: "Publier automatiquement si le seuil de complétude est atteint.",
    kind: "boolean",
  },
  {
    key: "moderation.candidateMinCompleteness",
    group: "moderation",
    labelFr: "Complétude minimale",
    descriptionFr: "Seuil (en %) pour l’approbation automatique d’un profil candidat.",
    kind: "number",
    unit: "%",
    min: 0,
    max: 100,
  },
  {
    key: "moderation.offerRequiresReview",
    group: "moderation",
    labelFr: "Validation des offres",
    descriptionFr: "Exiger une validation admin avant publication (sauf orgs vérifiées).",
    kind: "boolean",
  },
  {
    key: "moderation.recruiterMessagingRequiresVerified",
    group: "moderation",
    labelFr: "Messagerie réservée aux orgs vérifiées",
    descriptionFr: "Bloquer l’initiation de contact tant que l’organisation n’est pas vérifiée.",
    kind: "boolean",
  },
  {
    key: "moderation.autoHideReportThreshold",
    group: "moderation",
    labelFr: "Seuil de masquage auto",
    descriptionFr: "Nombre de signalements avant masquage automatique.",
    kind: "number",
    min: 1,
    max: 50,
  },
  {
    key: "moderation.forbiddenWords",
    group: "moderation",
    labelFr: "Mots interdits",
    descriptionFr: "Un mot ou expression par ligne. Déclenche une modération manuelle.",
    kind: "string-list",
  },
  {
    key: "billing.graceDays",
    group: "billing",
    labelFr: "Jours de grâce",
    descriptionFr: "Délai après échéance avant suspension de l’abonnement.",
    kind: "number",
    unit: "jours",
    min: 0,
    max: 30,
  },
  {
    key: "billing.vatRate",
    group: "billing",
    labelFr: "Taux de TVA",
    descriptionFr: "Taux entier en %. 0 = montants TTC égaux aux HT.",
    kind: "number",
    unit: "%",
    min: 0,
    max: 100,
  },
  {
    key: "billing.legal",
    group: "billing",
    labelFr: "Mentions légales factures",
    descriptionFr: "Informations affichées sur les factures PDF.",
    kind: "billing-legal",
  },
  {
    key: "privacy.hardDeleteAfterDays",
    group: "privacy",
    labelFr: "Suppression définitive",
    descriptionFr: "Délai avant purge d’un compte demandé à la suppression.",
    kind: "number",
    unit: "jours",
    min: 1,
    max: 365,
  },
  {
    key: "privacy.inactiveCvRetentionMonths",
    group: "privacy",
    labelFr: "Rétention CV inactifs",
    descriptionFr: "Durée de conservation des CV des comptes inactifs.",
    kind: "number",
    unit: "mois",
    min: 1,
    max: 120,
  },
  {
    key: "visibility.limitedFields",
    group: "visibility",
    labelFr: "Champs de la vue limitée",
    descriptionFr: "Données exposées au niveau LIMITED pour un recruteur gratuit.",
    kind: "visibility-limited",
  },
  {
    key: "contactRequest.expiresDays",
    group: "contact",
    labelFr: "Expiration des sollicitations",
    descriptionFr: "Durée de validité d’une demande de contact.",
    kind: "number",
    unit: "jours",
    min: 1,
    max: 180,
  },
  {
    key: "offers.defaultDurationDays",
    group: "offers",
    labelFr: "Durée d’offre par défaut",
    descriptionFr: "Nombre de jours de publication d’une offre.",
    kind: "number",
    unit: "jours",
    min: 1,
    max: 365,
  },
  {
    key: "offers.earlyAccessHours",
    group: "offers",
    labelFr: "Accès anticipé Premium",
    descriptionFr: "Délai avant qu’une offre early-access soit visible aux non-Premium.",
    kind: "number",
    unit: "heures",
    min: 0,
    max: 168,
  },
  {
    key: "offers.expireWarningDays",
    group: "offers",
    labelFr: "Alerte d’expiration",
    descriptionFr: "Jours avant expiration pour prévenir le recruteur.",
    kind: "number",
    unit: "jours",
    min: 1,
    max: 30,
  },
  {
    key: "offers.compatibleMatchMinScore",
    group: "offers",
    labelFr: "Score mini alerte offres",
    descriptionFr: "Score minimal pour notifier un candidat d’une offre compatible.",
    kind: "number",
    min: 0,
    max: 100,
  },
];

export const SETTING_GROUPS: Array<{
  id: SettingCatalogEntry["group"];
  titleFr: string;
  descriptionFr: string;
}> = [
  {
    id: "matching",
    titleFr: "Matching",
    descriptionFr: "Pondérations du score de pertinence.",
  },
  {
    id: "moderation",
    titleFr: "Modération",
    descriptionFr: "Règles d’approbation et de signalement.",
  },
  {
    id: "billing",
    titleFr: "Facturation",
    descriptionFr: "Grâce, TVA et mentions légales.",
  },
  {
    id: "privacy",
    titleFr: "Confidentialité",
    descriptionFr: "Conservation et suppression des données.",
  },
  {
    id: "visibility",
    titleFr: "Visibilité candidat",
    descriptionFr: "Champs de la projection LIMITED.",
  },
  {
    id: "offers",
    titleFr: "Offres",
    descriptionFr: "Durées, accès anticipé et alertes.",
  },
  {
    id: "contact",
    titleFr: "Sollicitations",
    descriptionFr: "Durée de vie des demandes de contact.",
  },
];

export function parseSettingValue(kind: SettingFieldKind, raw: unknown): unknown {
  switch (kind) {
    case "boolean":
      return z.boolean().parse(raw);
    case "number":
      return z.number().int().parse(raw);
    case "string-list":
      return z.array(z.string().trim().min(1).max(80)).max(200).parse(raw);
    case "matching-weights":
      return matchingWeightsSchema.parse(raw);
    case "billing-legal":
      return billingLegalSchema.parse(raw);
    case "visibility-limited":
      return visibilityLimitedFieldsSchema.parse(raw);
    default:
      return raw;
  }
}
