import { z, type ZodType } from "zod";

/**
 * The API's list envelope: `{count, page, page_size, total_pages, results}`.
 *
 *   const schools = await api.get("v1/console/schools/", { schema: paginated(schoolSchema) });
 */
export function paginated<T>(item: ZodType<T>) {
  return z.object({
    count: z.number().int(),
    page: z.number().int(),
    page_size: z.number().int(),
    total_pages: z.number().int(),
    results: z.array(item),
  });
}

export interface Paginated<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: T[];
}
