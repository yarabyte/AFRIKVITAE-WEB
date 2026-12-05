/**
 * Machine d'états des offres — docs/regles-metier.md §8.
 */

import type { OfferStatus } from "@/generated/prisma/client";
import { ConflictError } from "@/server/http/errors";

const TRANSITIONS: Record<OfferStatus, OfferStatus[]> = {
  DRAFT: ["PENDING_REVIEW", "PUBLISHED", "CLOSED"],
  PENDING_REVIEW: ["PUBLISHED", "CLOSED", "DRAFT"],
  PUBLISHED: ["SUSPENDED", "CLOSED", "EXPIRED"],
  SUSPENDED: ["PUBLISHED", "CLOSED", "EXPIRED"],
  CLOSED: [],
  EXPIRED: [],
};

export function assertOfferTransition(from: OfferStatus, to: OfferStatus): void {
  const allowed = TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new ConflictError(`Transition d'offre interdite : ${from} → ${to}.`);
  }
}

export function canPublishFrom(status: OfferStatus): boolean {
  return status === "DRAFT" || status === "SUSPENDED";
}

export function offerBadgeFr(
  status: OfferStatus,
  diffusionMode: "PUBLIC_TARGETED" | "CONFIDENTIAL",
):
  | "Active"
  | "Confidentielle"
  | "Brouillon"
  | "En validation"
  | "Suspendue"
  | "Clôturée"
  | "Expirée" {
  if (status === "PUBLISHED" && diffusionMode === "CONFIDENTIAL") return "Confidentielle";
  switch (status) {
    case "PUBLISHED":
      return "Active";
    case "DRAFT":
      return "Brouillon";
    case "PENDING_REVIEW":
      return "En validation";
    case "SUSPENDED":
      return "Suspendue";
    case "CLOSED":
      return "Clôturée";
    case "EXPIRED":
      return "Expirée";
    default:
      return "Brouillon";
  }
}

export const APPLICATION_STATUS_LABEL_FR: Record<string, string> = {
  SUBMITTED: "Reçue",
  IN_REVIEW: "En examen",
  SHORTLISTED: "En examen",
  INTERVIEW: "Entretien proposé",
  OFFER: "Proposition reçue",
  REJECTED: "Non retenue",
  HIRED: "Recrutée",
  WITHDRAWN: "Retirée",
};

export function applicationEventLabelFr(type: string, toStatus?: string | null): string {
  switch (type) {
    case "CV_VIEWED":
      return "CV PDF consulté";
    case "MESSAGE_RECEIVED":
      return "Réponse reçue";
    case "FORWARDED":
      return "Dossier transmis";
    case "STATUS_CHANGE":
      return toStatus
        ? `Statut : ${APPLICATION_STATUS_LABEL_FR[toStatus] ?? toStatus}`
        : "Statut mis à jour";
    case "NOTE":
      return "Note";
    default:
      return type;
  }
}

/** Événements STATUS_CHANGE visibles : SHORTLISTED masqué en « En examen ». */
export function isStatusVisibleToCandidate(status: string): boolean {
  return status !== "SHORTLISTED" ? true : true; // libellé masqué, événement visible
}
