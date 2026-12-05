/**
 * Clés de période mensuelle (fuseau Africa/Douala).
 * Format : `YYYY-MM` (ex. `2026-12`).
 */

const DOUALA_TZ = "Africa/Douala";

/** Mois calendaire courant à Douala, format `YYYY-MM`. */
export function currentPeriodKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DOUALA_TZ,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/** Début du jour UTC (pour agrégats journaliers). */
export function startOfUtcDay(date: Date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
