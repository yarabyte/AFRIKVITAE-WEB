import { z } from "zod";

import { UPLOAD_KINDS } from "@/server/storage/keys";

export const presignBodySchema = z.object({
  kind: z.enum(UPLOAD_KINDS),
  mimeType: z.string().min(3),
  sizeBytes: z.number().int().positive(),
});

export const presignResponseSchema = z.object({
  key: z.string(),
  uploadUrl: z.string().url(),
  expiresIn: z.number().int().positive(),
});
