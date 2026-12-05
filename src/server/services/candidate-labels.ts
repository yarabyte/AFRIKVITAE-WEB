import type { Availability, MobilityScope } from "@/generated/prisma/client";

export function availabilityLabelFr(value: Availability): string {
  switch (value) {
    case "IMMEDIATE":
      return "Disponible immédiatement";
    case "NOTICE":
      return "Disponible sous préavis";
    case "UNAVAILABLE":
      return "Indisponible";
    case "TO_DEFINE":
      return "Disponibilité à préciser";
    default:
      return "Disponibilité à préciser";
  }
}

export function mobilityScopeLabelFr(value: MobilityScope): string {
  switch (value) {
    case "LOCAL":
      return "locale";
    case "NATIONAL":
      return "nationale";
    case "AFRICA":
      return "Afrique";
    case "INTERNATIONAL":
      return "internationale";
    default:
      return "nationale";
  }
}
