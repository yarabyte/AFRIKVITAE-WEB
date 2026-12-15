import type { z } from "zod";

import type {
  favoriteBodySchema,
  favoritesListQuerySchema,
  favoritesListResponseSchema,
} from "@/schemas/recruiter";
import type { TalentCard } from "@/schemas/talent";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, QuotaExceededError } from "@/server/http/errors";
import { getEntitlements } from "@/server/policies/entitlements";
import { projectCandidate } from "@/server/policies/project-candidate";
import {
  assertCandidateVisible,
  loadCandidatesByIds,
  requireOrganizationId,
  resolvePhotoUrl,
  toProjectable,
} from "@/server/services/recruiter-helpers";

type FavoriteBody = z.infer<typeof favoriteBodySchema>;
type FavoritesQuery = z.infer<typeof favoritesListQuerySchema>;
type FavoritesListResponse = z.infer<typeof favoritesListResponseSchema>;

export async function listFavorites(
  viewer: Viewer,
  query: FavoritesQuery,
): Promise<FavoritesListResponse> {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  const limit = query.limit ?? 20;

  const favorites = await prisma.favorite.findMany({
    where: {
      organizationId,
      ...(query.listName ? { listName: query.listName } : {}),
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = favorites.length > limit;
  const page = hasMore ? favorites.slice(0, limit) : favorites;
  const loaded = await loadCandidatesByIds(page.map((f) => f.candidateId));
  const byId = new Map(loaded.map((c) => [c.id, c]));

  const items: FavoritesListResponse["items"] = [];
  for (const fav of page) {
    const candidate = byId.get(fav.candidateId);
    if (!candidate) continue;
    const photoUrl = await resolvePhotoUrl(candidate.photoKey);
    const card = projectCandidate(toProjectable(candidate), {
      level: "CARD",
      viewerEntitlements: entitlements,
      photoUrl,
    }) as TalentCard;
    items.push({
      ...card,
      note: fav.note,
      listName: fav.listName,
      favoritedAt: fav.createdAt.toISOString(),
    });
  }

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function addFavorite(viewer: Viewer, body: FavoriteBody) {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  const listName = body.listName ?? "Shortlist";

  await assertCandidateVisible(body.candidateId, organizationId);

  const quota = entitlements.quotas.FAVORITES_MAX;
  if (quota && quota.limit >= 0 && quota.used >= quota.limit) {
    throw new QuotaExceededError(undefined, {
      quotaKey: "FAVORITES_MAX",
      limit: quota.limit,
      used: quota.used,
    });
  }

  try {
    const fav = await prisma.favorite.create({
      data: {
        organizationId,
        candidateId: body.candidateId,
        addedById: viewer.user.id,
        note: body.note ?? null,
        listName,
      },
    });
    return { id: fav.id, candidateId: fav.candidateId, listName: fav.listName };
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      throw new ConflictError("Ce talent est déjà dans cette liste.");
    }
    throw error;
  }
}

export async function removeFavorite(viewer: Viewer, candidateId: string, listName = "Shortlist") {
  const organizationId = requireOrganizationId(viewer);
  const existing = await prisma.favorite.findUnique({
    where: {
      organizationId_candidateId_listName: {
        organizationId,
        candidateId,
        listName,
      },
    },
  });
  if (!existing) {
    throw new NotFoundError("Favori introuvable.");
  }
  await prisma.favorite.delete({ where: { id: existing.id } });
  return { deleted: true as const };
}

/** Ids favoris parmi une liste de candidats (pour étoiles sur les cartes recherche). */
export async function listFavoriteCandidateIds(
  viewer: Viewer,
  candidateIds: string[],
): Promise<string[]> {
  if (candidateIds.length === 0) return [];
  const organizationId = requireOrganizationId(viewer);
  const rows = await prisma.favorite.findMany({
    where: { organizationId, candidateId: { in: candidateIds } },
    select: { candidateId: true },
  });
  return rows.map((r) => r.candidateId);
}

export async function listFavoriteListNames(viewer: Viewer): Promise<string[]> {
  const organizationId = requireOrganizationId(viewer);
  const rows = await prisma.favorite.findMany({
    where: { organizationId },
    distinct: ["listName"],
    select: { listName: true },
    orderBy: { listName: "asc" },
  });
  return rows.map((r) => r.listName);
}

export async function countFavorites(viewer: Viewer, listName?: string): Promise<number> {
  const organizationId = requireOrganizationId(viewer);
  return prisma.favorite.count({
    where: {
      organizationId,
      ...(listName ? { listName } : {}),
    },
  });
}
