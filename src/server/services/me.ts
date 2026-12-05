import type { MeResponse } from "@/schemas/me";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";

/** Entitlements de base (W02). Quotas détaillés / compteurs → W08. */
async function getBasicEntitlements(viewer: Viewer): Promise<MeResponse["entitlements"]> {
  if (viewer.organizationId) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        organizationId: viewer.organizationId,
        status: "ACTIVE",
      },
      include: {
        plan: { include: { quotas: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    if (subscription) {
      const quotas: Record<string, number> = {};
      for (const q of subscription.plan.quotas) {
        quotas[q.key] = q.value;
      }
      return {
        planCode: subscription.plan.code,
        planNameFr: subscription.plan.nameFr,
        quotas,
      };
    }
  }

  if (viewer.role === "CANDIDATE") {
    const subscription = await prisma.subscription.findFirst({
      where: {
        candidateUserId: viewer.user.id,
        status: "ACTIVE",
      },
      include: {
        plan: { include: { quotas: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    if (subscription) {
      const quotas: Record<string, number> = {};
      for (const q of subscription.plan.quotas) {
        quotas[q.key] = q.value;
      }
      return {
        planCode: subscription.plan.code,
        planNameFr: subscription.plan.nameFr,
        quotas,
      };
    }
  }

  return { planCode: null, planNameFr: null, quotas: {} };
}

export async function getMe(viewer: Viewer): Promise<MeResponse> {
  const [candidateProfile, membership, unreadNotificationsCount, entitlements] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { userId: viewer.user.id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        completeness: true,
        primaryDomainId: true,
      },
    }),
    prisma.organizationMember.findFirst({
      where: { userId: viewer.user.id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.notification.count({
      where: { userId: viewer.user.id, readAt: null },
    }),
    getBasicEntitlements(viewer),
  ]);

  const onboardingComplete =
    viewer.role === "CANDIDATE"
      ? candidateProfile !== null
      : viewer.role === "RECRUITER"
        ? membership !== null
        : true;

  return {
    user: {
      id: viewer.user.id,
      email: viewer.user.email,
      name: viewer.user.name,
      emailVerified: viewer.user.emailVerified,
      role: viewer.user.role,
      status: viewer.user.status,
      locale: viewer.user.locale,
      image: viewer.user.image,
    },
    candidateProfile: candidateProfile
      ? {
          id: candidateProfile.id,
          firstName: candidateProfile.firstName,
          lastName: candidateProfile.lastName,
          completeness: candidateProfile.completeness,
          primaryDomainId: candidateProfile.primaryDomainId,
        }
      : null,
    organization: membership
      ? {
          id: membership.organization.id,
          name: membership.organization.name,
          verificationStatus: membership.organization.verificationStatus,
          memberRole: membership.role,
        }
      : null,
    entitlements,
    unreadNotificationsCount,
    features: {
      socialLogin: false,
    },
    onboardingComplete,
  };
}
