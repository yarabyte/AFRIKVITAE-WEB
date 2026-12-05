import type { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import type { savedSearchBodySchema, savedSearchesListResponseSchema } from "@/schemas/recruiter";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError, QuotaExceededError } from "@/server/http/errors";
import { getEntitlements, requireFeature } from "@/server/policies/entitlements";
import { requireOrganizationId } from "@/server/services/recruiter-helpers";

type SavedSearchBody = z.infer<typeof savedSearchBodySchema>;
type SavedSearchesListResponse = z.infer<typeof savedSearchesListResponseSchema>;

export async function listSavedSearches(viewer: Viewer): Promise<SavedSearchesListResponse> {
  const organizationId = requireOrganizationId(viewer);
  const rows = await prisma.savedSearch.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
  });

  return {
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      criteria: r.criteria as Record<string, unknown>,
      alertEnabled: r.alertEnabled,
      lastRunAt: r.lastRunAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function createSavedSearch(viewer: Viewer, body: SavedSearchBody) {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  requireFeature(
    entitlements,
    "SAVED_SEARCH_ALERTS",
    "Les alertes de recherche nécessitent la formule Recruteur Pro.",
  );

  const quota = entitlements.quotas.SAVED_SEARCH_ALERTS;
  if (quota && quota.limit >= 0 && quota.used >= quota.limit) {
    throw new QuotaExceededError(undefined, {
      quotaKey: "SAVED_SEARCH_ALERTS",
      limit: quota.limit,
      used: quota.used,
    });
  }

  const row = await prisma.savedSearch.create({
    data: {
      organizationId,
      createdById: viewer.user.id,
      name: body.name,
      criteria: body.criteria as Prisma.InputJsonValue,
      alertEnabled: body.alertEnabled ?? true,
    },
  });

  return {
    id: row.id,
    name: row.name,
    criteria: row.criteria as Record<string, unknown>,
    alertEnabled: row.alertEnabled,
    lastRunAt: null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function deleteSavedSearch(viewer: Viewer, id: string) {
  const organizationId = requireOrganizationId(viewer);
  const row = await prisma.savedSearch.findFirst({
    where: { id, organizationId },
  });
  if (!row) {
    throw new NotFoundError("Recherche enregistrée introuvable.");
  }
  await prisma.savedSearch.delete({ where: { id: row.id } });
  return { deleted: true as const };
}
