"use client";

import { paginated, type QueryParams } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { dashboardKeys } from "@/features/dashboard/api";
import { api } from "@/lib/api";

/** Teachers & staff (05/04, 05/05, 05/10): backend apps/people/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

export const staffRowSchema = z.object({
  id: z.string(),
  staff_id: text,
  title: text,
  full_name: z.string(),
  initials: text,
  photo: text,
  staff_type: z.string(),
  staff_type_label: text,
  department: ref.nullable(),
  position: text,
  phone: text,
  email: text,
  role: z.object({ key: z.string(), name: z.string() }).nullable(),
  account: z
    .object({ id: z.string(), status: z.string(), last_active_at: z.string().nullable() })
    .nullable(),
  status: z.string(),
  status_label: text,
});

export type StaffRow = z.infer<typeof staffRowSchema>;

export const staffSchema = staffRowSchema.extend({
  first_name: z.string(),
  last_name: z.string(),
  gender: text,
  date_of_birth: z.string().nullable(),
  ghana_card_number: text,
  ssnit_number: text,
  date_joined: z.string().nullable(),
  contract: text,
  qualification: text,
  left_on: z.string().nullable(),
  teaching: z.array(z.object({ subject: ref, school_class: ref, periods_per_week: z.number() })),
  class_teacher_of: z.array(ref),
  load: z.object({ classes: z.number(), subjects: z.number(), periods: z.number() }),
  permissions: z
    .object({
      extra: z.record(z.string(), z.array(z.string())),
      removed: z.record(z.string(), z.array(z.string())),
      effective: z.record(z.string(), z.array(z.string())),
    })
    .nullable(),
});

export type StaffMember = z.infer<typeof staffSchema>;

const countsSchema = z.object({
  staff: z.number(),
  teaching: z.number(),
  non_teaching: z.number(),
  invitations: z.number(),
  former: z.number(),
});

export type StaffCounts = z.infer<typeof countsSchema>;

const departmentsSchema = z.object({
  results: z.array(z.object({ id: z.string(), name: z.string() })),
});

const subjectsSchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      code: text,
      name: z.string(),
      levels: z.array(ref),
    }),
  ),
});

export type SubjectOption = z.infer<typeof subjectsSchema>["results"][number];

export const staffKeys = {
  all: ["school", "staff"] as const,
  list: (query: QueryParams) => ["school", "staff", "list", query] as const,
  counts: ["school", "staff", "counts"] as const,
  one: (id: string) => ["school", "staff", "one", id] as const,
  departments: ["school", "staff", "departments"] as const,
  subjects: ["school", "staff", "subjects"] as const,
};

export function useStaffList(query: QueryParams) {
  return useQuery({
    queryKey: staffKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/staff/", { query, schema: paginated(staffRowSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useStaffCounts() {
  return useQuery({
    queryKey: staffKeys.counts,
    queryFn: ({ signal }) => api.get("v1/staff/counts/", { schema: countsSchema, signal }),
  });
}

export function useStaffMember(id: string) {
  return useQuery({
    queryKey: staffKeys.one(id),
    queryFn: ({ signal }) => api.get(`v1/staff/${id}/`, { schema: staffSchema, signal }),
  });
}

/** Departments need Academic setup (view); without it the form leaves the field out. */
export function useDepartments(enabled: boolean) {
  return useQuery({
    queryKey: staffKeys.departments,
    queryFn: async ({ signal }) =>
      (await api.get("v1/academics/departments/", { schema: departmentsSchema, signal })).results,
    enabled,
  });
}

export function useSubjects(enabled: boolean) {
  return useQuery({
    queryKey: staffKeys.subjects,
    queryFn: async ({ signal }) =>
      (await api.get("v1/subjects/", { schema: subjectsSchema, signal })).results,
    enabled,
  });
}

function useRefreshStaff() {
  const client = useQueryClient();
  return (member?: StaffMember) => {
    void client.invalidateQueries({ queryKey: ["school", "staff", "list"] });
    void client.invalidateQueries({ queryKey: staffKeys.counts });
    void client.invalidateQueries({ queryKey: dashboardKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "settings", "users"] });
    if (member) client.setQueryData(staffKeys.one(member.id), member);
  };
}

export function useAddStaff() {
  const refresh = useRefreshStaff();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/staff/", body, { schema: staffSchema }),
    onSuccess: (member) => refresh(member),
  });
}

export function useUpdateStaff(id: string) {
  const refresh = useRefreshStaff();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.patch(`v1/staff/${id}/`, body, { schema: staffSchema }),
    onSuccess: (member) => refresh(member),
  });
}

export function useStaffStatus(id: string) {
  const refresh = useRefreshStaff();
  return useMutation({
    mutationFn: (status: "active" | "on_leave" | "former") =>
      api.post(`v1/staff/${id}/status/`, { status }, { schema: staffSchema }),
    onSuccess: (member) => refresh(member),
  });
}

export interface AccountInput {
  role: string;
  send_email: boolean;
  send_sms: boolean;
  require_two_step: boolean;
}

export function useCreateAccount(id: string) {
  const refresh = useRefreshStaff();
  return useMutation({
    mutationFn: (body: AccountInput) =>
      api.post(`v1/staff/${id}/account/`, body, { schema: staffSchema }),
    onSuccess: (member) => refresh(member),
  });
}
