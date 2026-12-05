import NotificationGenericEmail from "@/emails/notification-generic";
import { auth } from "@/server/auth";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, ForbiddenError, ValidationError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { sendMail } from "@/server/notifications/mailer";
import { audit } from "@/server/services/audit";
import { afterCandidateMutation } from "@/server/services/candidate-helpers";

async function getCandidateProfileId(userId: string): Promise<string | null> {
  const p = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return p?.id ?? null;
}

export async function deactivateAccount(
  viewer: Viewer,
  ctx: { request: Request; requestId: string },
) {
  if (viewer.user.status === "DELETED") {
    throw new ConflictError("Ce compte est déjà supprimé.");
  }

  const profileId = await getCandidateProfileId(viewer.user.id);

  if (profileId) {
    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { isActive: false, isSearchable: false },
    });
    await afterCandidateMutation(profileId, viewer.user.id, { significant: false });
  }

  await audit({ viewer, request: ctx.request, requestId: ctx.requestId }, "ACCOUNT_DEACTIVATED", {
    type: "User",
    id: viewer.user.id,
  });

  await notify(viewer.user.id, "PROFILE_STATUS_CHANGED", {
    title: "Profil désactivé",
    body: "Votre profil n'apparaît plus dans l'annuaire. Vos sessions restent actives.",
    data: { isActive: false },
  });

  return {
    status: "DEACTIVATED" as const,
    message: "Votre profil a été désactivé.",
  };
}

export async function reactivateAccount(
  viewer: Viewer,
  ctx: { request: Request; requestId: string },
) {
  if (viewer.user.status === "DELETED") {
    throw new ConflictError("Ce compte est supprimé et ne peut pas être réactivé.");
  }
  if (viewer.user.status === "SUSPENDED") {
    throw new ForbiddenError("Ce compte est suspendu.");
  }

  const profileId = await getCandidateProfileId(viewer.user.id);

  if (profileId) {
    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { isActive: true, isSearchable: true },
    });
    await afterCandidateMutation(profileId, viewer.user.id, { significant: false });
  }

  await audit({ viewer, request: ctx.request, requestId: ctx.requestId }, "ACCOUNT_REACTIVATED", {
    type: "User",
    id: viewer.user.id,
  });

  await notify(viewer.user.id, "PROFILE_STATUS_CHANGED", {
    title: "Profil activé",
    body: "Votre profil est de nouveau actif dans l'annuaire.",
    data: { isActive: true },
  });

  return {
    status: "ACTIVE" as const,
    message: "Votre profil a été réactivé.",
  };
}

export async function deleteAccount(
  viewer: Viewer,
  input: { password?: string; otp?: string },
  ctx: { request: Request; requestId: string },
) {
  if (!input.password && !input.otp) {
    throw new ValidationError("Confirmez la suppression par mot de passe ou code OTP.", {
      password: ["Mot de passe ou code OTP requis."],
    });
  }

  if (input.password) {
    try {
      await auth.api.verifyPassword({
        body: { password: input.password },
        headers: ctx.request.headers,
      });
    } catch {
      throw new ValidationError("Mot de passe incorrect.", {
        password: ["Mot de passe incorrect."],
      });
    }
  } else if (input.otp) {
    try {
      await auth.api.checkVerificationOTP({
        body: {
          email: viewer.user.email,
          type: "email-verification",
          otp: input.otp,
        },
      });
    } catch {
      throw new ValidationError("Code OTP invalide ou expiré.", {
        otp: ["Code OTP invalide ou expiré."],
      });
    }
  }

  const profileId = await getCandidateProfileId(viewer.user.id);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: viewer.user.id },
      data: { status: "DELETED", deletedAt: new Date() },
    });

    if (profileId) {
      await tx.candidateProfile.update({
        where: { id: profileId },
        data: {
          isActive: false,
          isSearchable: false,
          moderationStatus: "REJECTED",
        },
      });

      // Retrait immédiat de l'index plein texte (colonne searchDocument).
      await tx.$executeRaw`
        UPDATE "CandidateProfile"
        SET "searchDocument" = NULL
        WHERE id = ${profileId}
      `;
    }

    await tx.session.deleteMany({ where: { userId: viewer.user.id } });
    await tx.pushToken.deleteMany({ where: { userId: viewer.user.id } });
  });

  await audit({ viewer, request: ctx.request, requestId: ctx.requestId }, "ACCOUNT_DELETED", {
    type: "User",
    id: viewer.user.id,
  });

  await sendMail({
    to: viewer.user.email,
    subject: "Votre compte AFRIKVITAE a été supprimé",
    react: NotificationGenericEmail({
      title: "Compte supprimé",
      body: `Bonjour ${viewer.user.name}, votre compte AFRIKVITAE a bien été supprimé. Vos données personnelles seront effacées définitivement selon notre politique de conservation. Si vous n'êtes pas à l'origine de cette demande, contactez-nous immédiatement.`,
    }),
  }).catch(() => undefined);

  return {
    status: "DELETED" as const,
    message: "Votre compte a été supprimé.",
  };
}
