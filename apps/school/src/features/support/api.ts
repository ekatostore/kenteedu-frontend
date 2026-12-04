"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ensureCsrf } from "@/features/auth/api";
import { api } from "@/lib/api";

/** KenteEdu support sign-in, the school's side: backend apps/support/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const supportSessionSchema = z.object({
  id: z.string(),
  staff_name: z.string(),
  reason: z.string(),
  status: z.string(),
  status_label: z.string(),
  requested_at: text,
  request_expires_at: text,
  approved_at: text,
  approved_by: text,
  expires_at: text,
  started_at: text,
  ended_at: text,
  ended_by: text,
  decline_note: text,
});

export type SupportSession = z.infer<typeof supportSessionSchema>;

const accessSchema = z.object({
  can_answer: z.boolean(),
  waiting: z.array(supportSessionSchema),
  open: z.array(supportSessionSchema),
  history: z.array(supportSessionSchema),
});

const KEY = ["school", "support-access"] as const;

export function useSupportAccess() {
  return useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) =>
      api.get("v1/settings/support-access/", { schema: accessSchema, signal }),
    // A request or a visit can start while the page is open.
    refetchInterval: 30_000,
  });
}

export function useSupportAnswer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string;
      action: "approve" | "decline" | "end";
      note?: string;
    }) =>
      api.post(`v1/settings/support-access/${id}/${action}/`, note ? { note } : {}, {
        schema: supportSessionSchema,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: KEY });
      void client.invalidateQueries({ queryKey: ["school", "notifications"] });
    },
  });
}

/** The console's one-time link signs this browser in as support. */
export async function enterSupport(ticket: string): Promise<{ status: string }> {
  await ensureCsrf();
  return api.post(
    "v1/auth/support/enter/",
    { ticket },
    { schema: z.object({ status: z.string() }) },
  );
}
