import { z } from "zod";

export const labeledEnumSchema = z.object({
  code: z.string(),
  labelFr: z.string(),
  labelEn: z.string(),
});

export const okDeletedSchema = z.object({ deleted: z.literal(true) });
export const okReadSchema = z.object({ id: z.string(), read: z.literal(true) });
export const okUpdatedCountSchema = z.object({ updated: z.number().int() });
