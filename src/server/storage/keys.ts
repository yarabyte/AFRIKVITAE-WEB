import { randomUUID } from "node:crypto";

export const UPLOAD_KINDS = ["PHOTO", "CV", "LOGO", "ATTACHMENT", "EVIDENCE"] as const;

export type UploadKind = (typeof UPLOAD_KINDS)[number];

const KIND_FOLDER: Record<UploadKind, string> = {
  PHOTO: "photo",
  CV: "cv",
  LOGO: "logo",
  ATTACHMENT: "attachment",
  EVIDENCE: "evidence",
};

const MIME_BY_KIND: Record<UploadKind, readonly string[]> = {
  PHOTO: ["image/jpeg", "image/png", "image/webp"],
  CV: ["application/pdf"],
  LOGO: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
  ATTACHMENT: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
  EVIDENCE: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
};

const MAX_BYTES_BY_KIND: Record<UploadKind, number> = {
  PHOTO: 5 * 1024 * 1024,
  CV: 10 * 1024 * 1024,
  LOGO: 5 * 1024 * 1024,
  ATTACHMENT: 10 * 1024 * 1024,
  EVIDENCE: 10 * 1024 * 1024,
};

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export function assertUploadConstraints(input: {
  kind: UploadKind;
  mimeType: string;
  sizeBytes: number;
}): void {
  const allowed = MIME_BY_KIND[input.kind];
  if (!allowed.includes(input.mimeType)) {
    throw new Error(`MIME_NOT_ALLOWED:${input.mimeType}`);
  }
  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_BYTES_BY_KIND[input.kind]) {
    throw new Error(`SIZE_INVALID:${input.sizeBytes}`);
  }
}

export function buildObjectKey(input: {
  kind: UploadKind;
  userId: string;
  mimeType: string;
}): string {
  const ext = EXT_BY_MIME[input.mimeType] ?? "bin";
  return `${KIND_FOLDER[input.kind]}/${input.userId}/${randomUUID()}.${ext}`;
}

export function parseObjectKey(key: string): {
  kindFolder: string;
  userId: string;
  fileName: string;
} | null {
  const parts = key.split("/");
  if (parts.length !== 3) return null;
  const [kindFolder, userId, fileName] = parts;
  if (!kindFolder || !userId || !fileName) return null;
  return { kindFolder, userId, fileName };
}

export function kindFromKey(key: string): UploadKind | null {
  const parsed = parseObjectKey(key);
  if (!parsed) return null;
  const entry = Object.entries(KIND_FOLDER).find(([, folder]) => folder === parsed.kindFolder);
  return (entry?.[0] as UploadKind | undefined) ?? null;
}

export function maxBytesForKind(kind: UploadKind): number {
  return MAX_BYTES_BY_KIND[kind];
}

export function allowedMimesForKind(kind: UploadKind): readonly string[] {
  return MIME_BY_KIND[kind];
}
