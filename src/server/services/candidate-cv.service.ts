import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { formatDateDouala } from "@/lib/format";
import { NotFoundError, ValidationError } from "@/server/http/errors";
import {
  afterCandidateMutation,
  requireCandidateProfile,
} from "@/server/services/candidate-helpers";
import { confirmUpload, createDownloadUrl, deleteObject } from "@/server/storage";

const MAX_CV_VERSIONS = 3;

function cvLabel(uploadedAt: Date): string {
  return `Mis à jour le ${formatDateDouala(uploadedAt, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
}

export async function getCurrentCv(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV", isCurrent: true },
  });
  if (!cv) throw new NotFoundError("Aucun CV téléversé.");

  const versionCount = await prisma.candidateDocument.count({
    where: { candidateId: profile.id, kind: "CV" },
  });

  return {
    fileName: cv.fileName,
    sizeBytes: cv.sizeBytes,
    mimeType: cv.mimeType,
    uploadedAt: cv.uploadedAt.toISOString(),
    uploadedAtLabel: cvLabel(cv.uploadedAt),
    versionCount,
  };
}

export async function uploadCv(viewer: Viewer, input: { key: string; fileName: string }) {
  const profile = await requireCandidateProfile(viewer);
  const confirmed = await confirmUpload(input.key, viewer.user.id);
  if (!confirmed.key.startsWith("cv/")) {
    throw new ValidationError("La clé ne correspond pas à un CV.", {
      key: ["Type de fichier attendu : CV."],
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.candidateDocument.updateMany({
      where: { candidateId: profile.id, kind: "CV", isCurrent: true },
      data: { isCurrent: false },
    });

    await tx.candidateDocument.create({
      data: {
        candidateId: profile.id,
        kind: "CV",
        storageKey: confirmed.key,
        fileName: input.fileName,
        mimeType: confirmed.contentType,
        sizeBytes: confirmed.sizeBytes,
        isCurrent: true,
        uploadedAt: new Date(),
      },
    });

    const versions = await tx.candidateDocument.findMany({
      where: { candidateId: profile.id, kind: "CV" },
      orderBy: { uploadedAt: "desc" },
    });

    const toDelete = versions.slice(MAX_CV_VERSIONS);
    for (const old of toDelete) {
      await tx.candidateDocument.delete({ where: { id: old.id } });
      await deleteObject(old.storageKey).catch(() => undefined);
    }
  });

  await afterCandidateMutation(profile.id, viewer.user.id);
  return getCurrentCv(viewer);
}

export async function deleteCurrentCv(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV", isCurrent: true },
  });
  if (!cv) throw new NotFoundError("Aucun CV téléversé.");

  await prisma.candidateDocument.delete({ where: { id: cv.id } });
  await deleteObject(cv.storageKey).catch(() => undefined);

  // Promote previous version if any
  const previous = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV" },
    orderBy: { uploadedAt: "desc" },
  });
  if (previous) {
    await prisma.candidateDocument.update({
      where: { id: previous.id },
      data: { isCurrent: true },
    });
  }

  await afterCandidateMutation(profile.id, viewer.user.id);
  return { deleted: true as const };
}

export async function downloadOwnCv(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV", isCurrent: true },
  });
  if (!cv) throw new NotFoundError("Aucun CV téléversé.");

  const { downloadUrl, expiresIn } = await createDownloadUrl(cv.storageKey, 300);
  return {
    downloadUrl,
    expiresIn,
    fileName: cv.fileName,
  };
}
