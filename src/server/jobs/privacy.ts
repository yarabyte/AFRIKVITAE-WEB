import { prisma } from "@/server/db";
import { logger } from "@/server/logger";
import { getAppSetting } from "@/server/services/settings";
import { deleteObject } from "@/server/storage/uploads";

/**
 * Purge des comptes DELETED depuis N jours + CV inactifs.
 */
export async function runPrivacyPurge(now = new Date()): Promise<{
  usersPurged: number;
  cvsRemoved: number;
}> {
  const hardDeleteDays = await getAppSetting<number>("privacy.hardDeleteAfterDays", 30);
  const cvMonths = await getAppSetting<number>("privacy.inactiveCvRetentionMonths", 24);

  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - hardDeleteDays);

  const users = await prisma.user.findMany({
    where: {
      status: "DELETED",
      updatedAt: { lt: cutoff },
    },
    include: {
      candidateProfile: {
        include: { documents: true },
      },
    },
    take: 50,
  });

  let usersPurged = 0;
  for (const user of users) {
    try {
      const keys: string[] = [];
      if (user.candidateProfile?.photoKey) keys.push(user.candidateProfile.photoKey);
      for (const doc of user.candidateProfile?.documents ?? []) {
        keys.push(doc.storageKey);
      }
      for (const key of keys) {
        await deleteObject(key).catch((err) => {
          logger.warn({ err, key }, "privacy.delete_object_failed");
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          email: `deleted-${user.id}@anonymized.local`,
          name: "Compte supprimé",
          image: null,
        },
      });

      if (user.candidateProfile) {
        await prisma.candidateProfile.update({
          where: { id: user.candidateProfile.id },
          data: {
            firstName: "Anonyme",
            lastName: "Anonyme",
            summary: null,
            headline: null,
            photoKey: null,
            isActive: false,
            isSearchable: false,
          },
        });
        await prisma.candidateDocument.deleteMany({
          where: { candidateId: user.candidateProfile.id },
        });
      }

      usersPurged += 1;
    } catch (error) {
      logger.error({ err: error, userId: user.id }, "privacy.user_purge_failed");
    }
  }

  const cvCutoff = new Date(now);
  cvCutoff.setUTCMonth(cvCutoff.getUTCMonth() - cvMonths);

  const oldCvs = await prisma.candidateDocument.findMany({
    where: {
      kind: "CV",
      updatedAt: { lt: cvCutoff },
      candidate: {
        isActive: false,
        user: { status: { in: ["ACTIVE", "DEACTIVATED"] } },
      },
    },
    take: 50,
  });

  let cvsRemoved = 0;
  for (const doc of oldCvs) {
    await deleteObject(doc.storageKey).catch(() => undefined);
    await prisma.candidateDocument.delete({ where: { id: doc.id } }).catch(() => undefined);
    cvsRemoved += 1;
  }

  return { usersPurged, cvsRemoved };
}
