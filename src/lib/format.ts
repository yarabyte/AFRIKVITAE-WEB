/**
 * Formatage montants et dates AFRIKVITAE.
 *
 * Décision (docs/decisions.md) : séparateur de milliers = espace fine
 * insécable U+202F, comme produit par `Intl.NumberFormat('fr-FR')`.
 * Affichage : `45 000 FCFA` (police mono / `tabular-nums` côté UI).
 */

const DOUALA_TZ = "Africa/Douala";

export function formatXAF(amount: number): string {
  const formatted = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} FCFA`;
}

export function formatDateDouala(
  date: Date | string | number,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  },
): string {
  const value = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: DOUALA_TZ,
    ...options,
  }).format(value);
}
