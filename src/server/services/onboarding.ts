import type { OnboardingRoleBody } from "@/schemas/onboarding";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { AppError } from "@/server/http/errors";

function splitDisplayName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return { firstName: "Utilisateur", lastName: "" };
  if (parts.length === 1) return { firstName: first, lastName: "" };
  return { firstName: first, lastName: parts.slice(1).join(" ") };
}

function normalizeWebsite(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Abonnement gratuit Découverte : période longue (intervalle plan = NONE). */
function discoveryPeriod() {
  const start = new Date();
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 100);
  return { start, end };
}

export async function completeOnboardingRole(viewer: Viewer, input: OnboardingRoleBody) {
  if (viewer.user.role && viewer.user.role !== input.role) {
    throw new AppError(
      "CONFLICT",
      "Le rôle choisi à l'inscription ne correspond pas à cette demande d'onboarding.",
    );
  }

  if (input.role === "CANDIDATE") {
    return onboardCandidate(viewer, input);
  }
  return onboardRecruiter(viewer, input);
}

async function onboardCandidate(viewer: Viewer, input: OnboardingRoleBody) {
  const existing = await prisma.candidateProfile.findUnique({
    where: { userId: viewer.user.id },
  });
  if (existing) {
    return {
      role: "CANDIDATE" as const,
      candidateProfileId: existing.id,
      organizationId: null as string | null,
      created: false,
    };
  }

  const domain = await prisma.domain.findFirst({
    where: { id: input.primaryDomainId, isActive: true },
  });
  if (!domain) {
    throw new AppError("VALIDATION_ERROR", "Domaine d'expertise introuvable.", {
      fieldErrors: { primaryDomainId: ["Domaine d'expertise introuvable."] },
    });
  }

  const fromName = splitDisplayName(viewer.user.name);
  const firstName = input.firstName?.trim() || fromName.firstName;
  const lastName = input.lastName?.trim() || fromName.lastName || firstName;

  const result = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: viewer.user.id },
      data: { role: "CANDIDATE" },
    });

    const profile = await tx.candidateProfile.create({
      data: {
        userId: viewer.user.id,
        firstName,
        lastName,
        primaryDomainId: domain.id,
      },
    });

    return profile;
  });

  return {
    role: "CANDIDATE" as const,
    candidateProfileId: result.id,
    organizationId: null as string | null,
    created: true,
  };
}

async function onboardRecruiter(viewer: Viewer, input: OnboardingRoleBody) {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: viewer.user.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
  if (membership) {
    return {
      role: "RECRUITER" as const,
      candidateProfileId: null as string | null,
      organizationId: membership.organizationId,
      created: false,
    };
  }

  const plan = await prisma.plan.findUnique({
    where: { code: "RECRUITER_DISCOVERY" },
  });
  if (!plan || !plan.isActive) {
    throw new AppError("INTERNAL_ERROR", "Le plan Découverte est indisponible.");
  }

  const orgName = (input.organizationName ?? "").trim();
  if (orgName.length < 2) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Le nom de l'organisation est requis pour un recruteur.",
      {
        fieldErrors: {
          organizationName: ["Le nom de l'organisation est requis pour un recruteur."],
        },
      },
    );
  }

  if (input.sectorDomainId) {
    const sector = await prisma.domain.findFirst({
      where: { id: input.sectorDomainId, isActive: true },
      select: { id: true },
    });
    if (!sector) {
      throw new AppError("VALIDATION_ERROR", "Secteur d'activité introuvable.", {
        fieldErrors: { sectorDomainId: ["Secteur d'activité introuvable."] },
      });
    }
  }

  if (input.countryId) {
    const country = await prisma.country.findFirst({
      where: { id: input.countryId },
      select: { id: true },
    });
    if (!country) {
      throw new AppError("VALIDATION_ERROR", "Pays introuvable.", {
        fieldErrors: { countryId: ["Pays introuvable."] },
      });
    }
  }

  if (input.cityId) {
    const city = await prisma.city.findFirst({
      where: {
        id: input.cityId,
        ...(input.countryId ? { countryId: input.countryId } : {}),
      },
      select: { id: true },
    });
    if (!city) {
      throw new AppError("VALIDATION_ERROR", "Ville introuvable.", {
        fieldErrors: { cityId: ["Ville introuvable."] },
      });
    }
  }

  const website = normalizeWebsite(input.website);
  const emailDomain = viewer.user.email.split("@")[1]?.toLowerCase() ?? null;
  const { start, end } = discoveryPeriod();

  const result = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: viewer.user.id },
      data: { role: "RECRUITER" },
    });

    const organization = await tx.organization.create({
      data: {
        name: orgName,
        sectorDomainId: input.sectorDomainId ?? null,
        countryId: input.countryId ?? null,
        cityId: input.cityId ?? null,
        website: website ?? null,
        professionalEmailDomain: emailDomain,
        members: {
          create: {
            userId: viewer.user.id,
            role: "OWNER",
          },
        },
        subscriptions: {
          create: {
            planId: plan.id,
            status: "ACTIVE",
            currentPeriodStart: start,
            currentPeriodEnd: end,
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: viewer.user.id,
        actorRole: "RECRUITER",
        action: "ORGANIZATION_CREATED",
        entityType: "Organization",
        entityId: organization.id,
        metadata: { planCode: "RECRUITER_DISCOVERY", via: "onboarding" },
      },
    });

    return organization;
  });

  return {
    role: "RECRUITER" as const,
    candidateProfileId: null as string | null,
    organizationId: result.id,
    created: true,
  };
}
