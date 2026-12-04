import { createQueryClientGetter } from "@repo/api/query";

/** The query client shared by both apps' conventions (packages/api/src/query.ts). */
export const getQueryClient = createQueryClientGetter();
