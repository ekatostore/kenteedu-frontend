"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Reports & analytics (04/06): backend apps/reports/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const reportSchema = z.object({
  key: z.string(),
  title: z.string(),
  description: text,
  formats: z.array(z.string()),
  params: z.array(z.string()),
  needs_class: z.boolean(),
});

export type Report = z.infer<typeof reportSchema>;

const catalogueSchema = z.object({
  sections: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      module: z.string().nullable(),
      reports: z.array(reportSchema),
    }),
  ),
});

export type Catalogue = z.infer<typeof catalogueSchema>;

const scheduleSchema = z.object({
  id: z.string(),
  report: z.string(),
  title: z.string(),
  params: z.record(z.string(), z.string()),
  frequency: z.string(),
  weekday: z.number().nullable(),
  day_of_month: z.number().nullable(),
  recipients: z.array(z.string()),
  active: z.boolean(),
  owner: text,
  last_sent_on: text,
  last_error: text,
});

export type Schedule = z.infer<typeof scheduleSchema>;

export const reportKeys = {
  catalogue: ["school", "reports", "catalogue"] as const,
  schedules: ["school", "reports", "schedules"] as const,
};

export function useCatalogue() {
  return useQuery({
    queryKey: reportKeys.catalogue,
    queryFn: ({ signal }) => api.get("v1/reports/", { schema: catalogueSchema, signal }),
    staleTime: 60_000,
  });
}

export function useSchedules() {
  return useQuery({
    queryKey: reportKeys.schedules,
    queryFn: ({ signal }) =>
      api.get("v1/reports/scheduled/", { schema: z.array(scheduleSchema), signal }),
  });
}

export interface ScheduleBody {
  report: string;
  params: Record<string, string>;
  frequency: "weekly" | "monthly";
  weekday?: number;
  day_of_month?: number;
  recipients: string[];
  active: boolean;
}

function useAfterSchedule() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: reportKeys.schedules });
}

export function useSaveSchedule() {
  const after = useAfterSchedule();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Partial<ScheduleBody> }) =>
      id
        ? api.patch(`v1/reports/scheduled/${id}/`, body, { schema: scheduleSchema })
        : api.post("v1/reports/scheduled/", body, { schema: scheduleSchema }),
    onSuccess: after,
  });
}

export function useDeleteSchedule() {
  const after = useAfterSchedule();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/reports/scheduled/${id}/`),
    onSuccess: after,
  });
}

export function useSendNow() {
  const after = useAfterSchedule();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/reports/scheduled/${id}/send-now/`, undefined, { schema: scheduleSchema }),
    onSuccess: after,
  });
}
