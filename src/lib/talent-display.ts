import type { TalentCard } from "@/schemas/talent";

export function talentDisplayName(talent: Pick<TalentCard, "firstName" | "lastName">): string {
  return `${talent.firstName} ${talent.lastName}`.trim();
}

export function talentLocationLine(
  talent: Pick<TalentCard, "location" | "yearsExperience">,
): string {
  const place = [talent.location.cityNameFr, talent.location.countryNameFr]
    .filter(Boolean)
    .join(", ");
  const experience = `${talent.yearsExperience} ans d'exp.`;
  return place ? `${place} · ${experience}` : experience;
}
