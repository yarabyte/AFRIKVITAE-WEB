/**
 * Types et helpers purs (sans Prisma) pour les entitlements.
 */

import { PlanRequiredError } from "@/server/http/errors";

export type QuotaUsage = {
  limit: number;
  used: number;
  remaining: number | null;
};

export type Entitlements = {
  planCode: string;
  planName: string;
  status: string;
  periodEnd: string | null;
  features: Record<string, boolean>;
  quotas: Record<string, QuotaUsage>;
};

export function hasFeature(entitlements: Entitlements, feature: string): boolean {
  return (
    entitlements.features[feature] === true ||
    (entitlements.quotas[feature] !== undefined && entitlements.quotas[feature].limit > 0)
  );
}

export function requireFeature(
  entitlements: Entitlements,
  feature: string,
  message?: string,
): void {
  if (!hasFeature(entitlements, feature)) {
    throw new PlanRequiredError(message, { feature });
  }
}

export function searchResultsMax(entitlements: Entitlements): number | null {
  const q = entitlements.quotas.SEARCH_RESULTS_MAX;
  if (!q || q.limit < 0) return null;
  return q.limit;
}
