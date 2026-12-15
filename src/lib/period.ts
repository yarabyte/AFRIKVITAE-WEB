/**
 * Clés de période mensuelle (fuseau Africa/Douala).
 * Format : `YYYY-MM` (ex. `2026-12`).
 *
 * Douala = UTC+1 toute l'année (pas de DST) → minuit Douala = 23:00 UTC J-1.
 */

const DOUALA_TZ = "Africa/Douala";
/** Offset fixe Douala → UTC (heures). */
const DOUALA_UTC_OFFSET_HOURS = 1;

export type DashboardPeriodPreset = "7d" | "30d" | "90d" | "custom";

export type DashboardPeriod = {
  preset: DashboardPeriodPreset;
  from: Date;
  to: Date;
  fromDate: string;
  toDate: string;
};

type DoualaYmd = { year: number; month: number; day: number };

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

function doualaYmd(date: Date = new Date()): DoualaYmd {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DOUALA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return {
    year: Number(parts.find((p) => p.type === "year")?.value ?? "1970"),
    month: Number(parts.find((p) => p.type === "month")?.value ?? "01"),
    day: Number(parts.find((p) => p.type === "day")?.value ?? "01"),
  };
}

function formatYmd(ymd: DoualaYmd): string {
  return `${String(ymd.year).padStart(4, "0")}-${String(ymd.month).padStart(2, "0")}-${String(ymd.day).padStart(2, "0")}`;
}

/** Minuit Africa/Douala pour une date civile `YYYY-MM-DD`. */
export function doualaStartOfDay(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    throw new Error(`Date invalide : ${isoDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day, -DOUALA_UTC_OFFSET_HOURS, 0, 0, 0));
}

/** Fin exclusive du jour Africa/Douala (= minuit du lendemain). */
export function doualaEndExclusive(isoDate: string): Date {
  const start = doualaStartOfDay(isoDate);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

function addCalendarDays(ymd: DoualaYmd, delta: number): DoualaYmd {
  // Ancrage à midi UTC pour éviter les effets de bord autour de minuit
  const utc = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day + delta, 12, 0, 0));
  return doualaYmd(utc);
}

/**
 * Résout la fenêtre du tableau de bord admin.
 * Présets : N derniers jours calendaires Douala (inclus) jusqu'à aujourd'hui.
 * Personnalisé : `from` / `to` inclusifs, max 366 jours.
 */
export function resolveDashboardPeriod(input: {
  preset?: string | null;
  from?: string | null;
  to?: string | null;
  now?: Date;
}): DashboardPeriod {
  const now = input.now ?? new Date();
  const today = doualaYmd(now);
  const toDate = formatYmd(today);

  const rawPreset = input.preset ?? "30d";
  if (rawPreset === "custom") {
    const fromStr = input.from ?? formatYmd(addCalendarDays(today, -29));
    const toStr = input.to ?? toDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromStr) || !/^\d{4}-\d{2}-\d{2}$/.test(toStr)) {
      throw new Error("Les dates personnalisées doivent être au format AAAA-MM-JJ.");
    }
    if (fromStr > toStr) {
      throw new Error("La date de début doit précéder la date de fin.");
    }
    const from = doualaStartOfDay(fromStr);
    const to = doualaEndExclusive(toStr);
    const daySpan = (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000);
    if (daySpan > 366) {
      throw new Error("La période personnalisée ne peut pas dépasser 366 jours.");
    }
    return { preset: "custom", from, to, fromDate: fromStr, toDate: toStr };
  }

  const days = rawPreset === "7d" ? 7 : rawPreset === "90d" ? 90 : rawPreset === "30d" ? 30 : null;
  if (days === null) {
    throw new Error("Période invalide. Utilisez 7d, 30d, 90d ou custom.");
  }

  const fromYmd = addCalendarDays(today, -(days - 1));
  const fromDate = formatYmd(fromYmd);
  return {
    preset: rawPreset as Exclude<DashboardPeriodPreset, "custom">,
    from: doualaStartOfDay(fromDate),
    to: doualaEndExclusive(toDate),
    fromDate,
    toDate,
  };
}
