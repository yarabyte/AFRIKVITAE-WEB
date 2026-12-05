import type { z } from "zod";

import type { organizationResponseSchema, updateOrganizationBodySchema } from "@/schemas/recruiter";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import { requireOrganizationId, resolvePhotoUrl } from "@/server/services/recruiter-helpers";
import { confirmUpload } from "@/server/storage/uploads";

type OrganizationResponse = z.infer<typeof organizationResponseSchema>;
type UpdateOrganizationBody = z.infer<typeof updateOrganizationBodySchema>;

async function loadMembership(viewer: Viewer) {
  const organizationId = requireOrganizationId(viewer);
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: viewer.user.id },
    },
    include: {
      organization: {
        include: {
          sectorDomain: { select: { nameFr: true } },
          country: { select: { nameFr: true } },
          city: { select: { nameFr: true } },
        },
      },
    },
  });
  if (!membership) {
    throw new NotFoundError("Organisation introuvable.");
  }
  return membership;
}

function toResponse(
  membership: Awaited<ReturnType<typeof loadMembership>>,
  logoUrl: string | null,
): OrganizationResponse {
  const org = membership.organization;
  return {
    id: org.id,
    name: org.name,
    sectorDomainId: org.sectorDomainId,
    sectorDomainNameFr: org.sectorDomain?.nameFr ?? null,
    countryId: org.countryId,
    countryNameFr: org.country?.nameFr ?? null,
    cityId: org.cityId,
    cityNameFr: org.city?.nameFr ?? null,
    website: org.website,
    description: org.description,
    logoUrl,
    verificationStatus: org.verificationStatus,
    memberRole: membership.role,
  };
}

export async function getOrganization(viewer: Viewer): Promise<OrganizationResponse> {
  const membership = await loadMembership(viewer);
  const logoUrl = await resolvePhotoUrl(membership.organization.logoKey);
  return toResponse(membership, logoUrl);
}

export async function updateOrganization(
  viewer: Viewer,
  body: UpdateOrganizationBody,
): Promise<OrganizationResponse> {
  const membership = await loadMembership(viewer);
  if (membership.role !== "OWNER") {
    throw new ForbiddenError("Seul le propriétaire peut modifier l'organisation.");
  }

  const logoKey = body.logoKey;
  if (logoKey) {
    await confirmUpload(logoKey, viewer.user.id);
  }

  await prisma.organization.update({
    where: { id: membership.organizationId },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.sectorDomainId !== undefined ? { sectorDomainId: body.sectorDomainId } : {}),
      ...(body.countryId !== undefined ? { countryId: body.countryId } : {}),
      ...(body.cityId !== undefined ? { cityId: body.cityId } : {}),
      ...(body.website !== undefined ? { website: body.website } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(logoKey !== undefined ? { logoKey } : {}),
    },
  });

  const refreshed = await loadMembership(viewer);
  const logoUrl = await resolvePhotoUrl(refreshed.organization.logoKey);
  return toResponse(refreshed, logoUrl);
}
