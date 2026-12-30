import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "@/env";
import { ValidationError } from "@/server/http/errors";
import {
  assertUploadConstraints,
  buildObjectKey,
  kindFromKey,
  maxBytesForKind,
  parseObjectKey,
  type UploadKind,
} from "@/server/storage/keys";
import { getS3Client } from "@/server/storage/s3";

const PRESIGN_TTL_SECONDS = 5 * 60;

export async function createUploadUrl(input: {
  kind: UploadKind;
  userId: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<{ key: string; uploadUrl: string; expiresIn: number }> {
  try {
    assertUploadConstraints(input);
  } catch (error) {
    const message = error instanceof Error ? error.message : "INVALID_UPLOAD";
    if (message.startsWith("MIME_NOT_ALLOWED")) {
      throw new ValidationError("Type de fichier non autorisé.", {
        mimeType: ["Type de fichier non autorisé pour ce document."],
      });
    }
    throw new ValidationError("Taille de fichier invalide.", {
      sizeBytes: [`Taille maximale : ${maxBytesForKind(input.kind)} octets.`],
    });
  }

  const key = buildObjectKey(input);
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: PRESIGN_TTL_SECONDS });
  return { key, uploadUrl, expiresIn: PRESIGN_TTL_SECONDS };
}

async function readObjectHead(key: string) {
  const client = getS3Client();
  return client.send(
    new HeadObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
  );
}

async function assertPdfSignature(key: string): Promise<void> {
  const client = getS3Client();
  const object = await client.send(
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Range: "bytes=0-4",
    }),
  );
  const bytes = await object.Body?.transformToByteArray();
  if (!bytes || bytes.length < 4) {
    throw new ValidationError("Le fichier PDF est invalide ou vide.", {
      key: ["Signature PDF manquante."],
    });
  }
  const header = String.fromCharCode(...bytes.slice(0, 4));
  if (header !== "%PDF") {
    throw new ValidationError("Le fichier n'est pas un PDF valide.", {
      key: ["Signature %PDF absente."],
    });
  }
}

export async function confirmUpload(
  key: string,
  expectedUserId: string,
): Promise<{
  key: string;
  contentType: string;
  sizeBytes: number;
}> {
  const parsed = parseObjectKey(key);
  if (!parsed || parsed.userId !== expectedUserId) {
    throw new ValidationError("Clé de fichier invalide.", {
      key: ["Clé de fichier invalide."],
    });
  }
  const kind = kindFromKey(key);
  if (!kind) {
    throw new ValidationError("Type de document inconnu.", {
      key: ["Type de document inconnu."],
    });
  }

  let head;
  try {
    head = await readObjectHead(key);
  } catch {
    throw new ValidationError("Fichier introuvable. Téléversez-le d'abord.", {
      key: ["Fichier introuvable sur le stockage."],
    });
  }

  const contentType = head.ContentType ?? "";
  const sizeBytes = head.ContentLength ?? 0;

  try {
    assertUploadConstraints({ kind, mimeType: contentType, sizeBytes });
  } catch {
    await deleteObject(key);
    throw new ValidationError("Le fichier téléversé ne respecte pas les règles.", {
      key: ["Contrôle MIME / taille échoué."],
    });
  }

  if (kind === "CV" || contentType === "application/pdf") {
    try {
      await assertPdfSignature(key);
    } catch (error) {
      await deleteObject(key);
      throw error;
    }
  }

  return { key, contentType, sizeBytes };
}

export async function createDownloadUrl(
  key: string,
  ttlSeconds = PRESIGN_TTL_SECONDS,
): Promise<{ downloadUrl: string; expiresIn: number }> {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
  });
  const downloadUrl = await getSignedUrl(client, command, { expiresIn: ttlSeconds });
  return { downloadUrl, expiresIn: ttlSeconds };
}

/** Lecture serveur complète d'un objet (analyse du CV). */
export async function readObjectBytes(key: string): Promise<Uint8Array> {
  const client = getS3Client();
  const object = await client.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
  const bytes = await object.Body?.transformToByteArray();
  if (!bytes || bytes.byteLength === 0) {
    throw new Error("Objet vide sur le stockage.");
  }
  return bytes;
}

export async function deleteObject(key: string): Promise<void> {
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
  );
}

/** Écriture serveur directe (factures PDF, etc.). */
export async function putObjectBytes(input: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<void> {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );
}

/** Utilitaire de test : écrit un objet directement (sans URL pré-signée). */
export async function putObjectForTests(input: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<void> {
  return putObjectBytes(input);
}
