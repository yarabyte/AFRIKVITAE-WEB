import { z } from "zod";

/** Offset pagination for admin tables (page 1-based). */
export const adminOffsetQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(200).optional(),
  sort: z.string().trim().max(64).optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type AdminOffsetQuery = z.infer<typeof adminOffsetQuerySchema>;

export function adminOffsetPaginated<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  });
}

export type AdminOffsetPage<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export function buildAdminOffsetPage<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): AdminOffsetPage<T> {
  return {
    items,
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export const adminCsvExportSchema = z.object({
  csv: z.string(),
  fileName: z.string(),
});

export type AdminCsvExport = z.infer<typeof adminCsvExportSchema>;

export const adminReasonBodySchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});

export const adminIdParamsSchema = z.object({
  id: z.string().min(1),
});
