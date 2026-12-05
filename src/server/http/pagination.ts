import { z } from "zod";

export const paginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function paginated<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    nextCursor: z.string().nullable(),
    total: z.number().int().nonnegative().optional(),
  });
}

export type Paginated<T> = {
  items: T[];
  nextCursor: string | null;
  total?: number;
};

export function buildPaginatedResult<T extends { id: string }>(
  items: T[],
  limit: number,
  total?: number,
): Paginated<T> {
  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;
  const last = page[page.length - 1];
  return {
    items: page,
    nextCursor: hasMore && last ? last.id : null,
    ...(total === undefined ? {} : { total }),
  };
}
