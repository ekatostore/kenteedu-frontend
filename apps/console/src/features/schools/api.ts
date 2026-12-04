"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const money = z.union([z.string(), z.number()]).transform(String);

export const SCHOOL_STATUSES = [
  "draft",
  "provisioning",
  "failed",
  "trial",
  "active",
  "read_only",
  "suspended",
  "archived",
] as const;
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number];

export const DATABASE_STATUSES = [
  "pending",
  "healthy",
  "migrating",
  "migration_failed",
  "archived",
  "restoring",
] as const;
export type DatabaseStatus = (typeof DATABASE_STATUSES)[number];

const schoolItemSchema = z.object({
  id: z.string(),
  tenant_id: z.string(),
  name: z.string(),
  slug: z.string(),
  address: z.string(),
  region: text,
  city: text,
  status: z.enum(SCHOOL_STATUSES),
  status_label: z.string(),
  database_status: z.enum(DATABASE_STATUSES),
  database_status_label: z.string(),
  plan: z.string().nullable(),
  renews: z.string().nullable(),
  created_at: z.string(),
});

export type SchoolItem = z.infer<typeof schoolItemSchema>;

const listSchema = paginated(schoolItemSchema).extend({
  counts: z.record(z.string(), z.number()),
});

const subscriptionSchema = z.object({
  plan: z.string(),
  plan_label: z.string(),
  price_per_student: money,
  per: z.string(),
  grace_days: z.number(),
  status: z.string(),
  status_label: z.string(),
  estimated_students: z.number().nullable(),
  discount: z.string(),
  starts_on: z.string().nullable(),
  trial_ends_on: z.string().nullable(),
  renews_on: z.string().nullable(),
  first_invoice: z.object({ sentence: z.string() }).nullable().catch(null),
});

export const schoolDetailSchema = schoolItemSchema.extend({
  school_type: text,
  official_email: text,
  phone: text,
  phone_display: text,
  allowed_modules: z.array(z.string()),
  seed_defaults: z.boolean(),
  subscription: subscriptionSchema.nullable(),
  database: z.object({
    name: z.string(),
    server: z.string(),
    server_label: z.string(),
    status: z.enum(DATABASE_STATUSES),
    status_label: z.string(),
    schema_version: text,
    up_to_date: z.boolean(),
    migrated_at: z.string().nullable(),
    size_bytes: z.number().nullable(),
  }),
  admins: z.array(z.object({ full_name: text, email: text, phone: text, role_label: z.string() })),
  suspension: z
    .object({
      suspended_at: z.string().nullable(),
      until: z.string().nullable(),
      reason: text,
      message: text,
    })
    .nullable(),
  onboarding_request: z.object({ id: z.string(), reference: z.string() }).nullable(),
  went_live_at: z.string().nullable(),
});

export type SchoolDetail = z.infer<typeof schoolDetailSchema>;

const optionsSchema = z.object({
  plans: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      price_per_student: money,
      per: z.string(),
      grace_days: z.number(),
    }),
  ),
  trial_days: z.array(z.number()),
  discounts: z.array(z.object({ code: z.string(), label: z.string(), percent: z.number() })),
  servers: z.array(z.object({ name: z.string(), label: z.string(), region: text })),
  school_types: z.array(z.object({ value: z.string(), label: z.string() })),
  optional_modules: z.array(z.object({ id: z.string(), label: z.string() })),
  schema_version: text,
});

export type SchoolOptions = z.infer<typeof optionsSchema>;
export type PlanOption = SchoolOptions["plans"][number];

const slugCheckSchema = z.object({
  slug: z.string(),
  available: z.boolean(),
  reason: z.string().nullable(),
  address: text,
  database_name: text,
});

export type SlugCheck = z.infer<typeof slugCheckSchema>;

const draftSchema = z.object({
  name: z.string(),
  school_type: text,
  region: text,
  city: text,
  official_email: text,
  phone: text,
  slug: text,
  admin: z.object({ full_name: text, email: text, phone: text }),
  send_invitation: z.boolean(),
  subscription: z.object({
    plan: z.string(),
    estimated_students: z.number(),
    trial_days: z.number(),
    discount: z.string(),
  }),
  allowed_modules: z.array(z.string()),
  seed_defaults: z.boolean(),
  onboarding_request: z.string(),
});

export type SchoolDraft = z.infer<typeof draftSchema>;

export const STEP_STATUSES = ["pending", "running", "done", "failed", "skipped"] as const;

export const provisioningSchema = z.object({
  status: z.enum(["queued", "running", "succeeded", "failed"]),
  progress: z.number(),
  steps: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      status: z.enum(STEP_STATUSES).catch("pending"),
      detail: text,
    }),
  ),
  log: text,
  error: text,
  started_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  summary: z.object({
    sign_in_address: text,
    database: text,
    plan: z.string().nullable(),
    admin: text,
  }),
});

export type Provisioning = z.infer<typeof provisioningSchema>;

const invoiceRowSchema = z.object({
  number: z.string(),
  period: text,
  total: money,
  balance: money,
  issued_on: z.string().nullable(),
  due_on: z.string().nullable(),
  status: z.string(),
  status_label: z.string(),
});

export type InvoiceRow = z.infer<typeof invoiceRowSchema>;

const backupSchema = z.object({
  id: z.string(),
  status: z.string(),
  status_label: z.string(),
  kind_label: z.string(),
  started_at: z.string(),
  finished_at: z.string().nullable(),
  size_bytes: z.number().nullable(),
});

export type BackupRow = z.infer<typeof backupSchema>;

// --- keys and queries ----------------------------------------------------------------------------

export interface SchoolFilters {
  q: string;
  status: string;
  plan: string;
  region: string;
  page: number;
}

export const PAGE_SIZE = 20;

export const schoolKeys = {
  all: ["console", "schools"] as const,
  list: (filters: SchoolFilters) => ["console", "schools", "list", filters] as const,
  school: (id: string) => ["console", "schools", "school", id] as const,
  provisioning: (id: string) => ["console", "schools", "school", id, "provisioning"] as const,
  invoices: (id: string) => ["console", "schools", "school", id, "invoices"] as const,
  backups: (id: string) => ["console", "schools", "school", id, "backups"] as const,
  options: ["console", "schools", "options"] as const,
  slug: (slug: string) => ["console", "schools", "slug", slug] as const,
  draft: (requestId: string) => ["console", "schools", "draft", requestId] as const,
};

export function useSchools(filters: SchoolFilters) {
  return useQuery({
    queryKey: schoolKeys.list(filters),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/schools/`, {
        query: {
          q: filters.q.trim() || undefined,
          status: filters.status || undefined,
          plan: filters.plan || undefined,
          region: filters.region || undefined,
          page: filters.page,
          page_size: PAGE_SIZE,
        },
        schema: listSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

/** `enabled: false` waits (the restore page only needs the school to undo). */
export function useSchool(id: string, enabled = true) {
  return useQuery({
    queryKey: schoolKeys.school(id),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/schools/${id}/`, { schema: schoolDetailSchema, signal }),
    enabled: enabled && id !== "",
  });
}

export function useSchoolOptions() {
  return useQuery({
    queryKey: schoolKeys.options,
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/schools/options/`, { schema: optionsSchema, signal }),
    staleTime: 10 * 60_000,
  });
}

export function useSlugCheck(slug: string) {
  return useQuery({
    queryKey: schoolKeys.slug(slug),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/schools/check-subdomain/`, {
        query: { slug },
        schema: slugCheckSchema,
        signal,
      }),
    enabled: slug.length >= 2,
    staleTime: 30_000,
  });
}

/** "Approve & create school": the form's starting values, from the join request. */
export function useSchoolDraft(requestId: string | null) {
  return useQuery({
    queryKey: schoolKeys.draft(requestId ?? ""),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/onboarding/requests/${requestId}/school-draft/`, {
        schema: draftSchema,
        signal,
      }),
    enabled: requestId !== null,
    staleTime: Infinity,
  });
}

/** Screen 05 asks every 2 seconds while the job runs, then stops. */
export function useProvisioning(id: string) {
  return useQuery({
    queryKey: schoolKeys.provisioning(id),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/schools/${id}/provisioning/`, { schema: provisioningSchema, signal }),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "succeeded" || status === "failed" ? false : 2_000;
    },
  });
}

export function useSchoolInvoices(id: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolKeys.invoices(id),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/billing/invoices/`, {
        query: { school: id, page_size: 5 },
        schema: paginated(invoiceRowSchema),
        signal,
      }),
    enabled,
  });
}

export function useLastBackup(id: string, enabled: boolean) {
  return useQuery({
    queryKey: schoolKeys.backups(id),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/backups/`, {
        query: { school: id, page_size: 1 },
        schema: paginated(backupSchema),
        signal,
      }),
    enabled,
    // A backup that's running is checked again until it finishes.
    refetchInterval: (query) =>
      query.state.data?.results[0]?.status === "running" ? 5_000 : false,
  });
}

// --- changes ---------------------------------------------------------------------------------------

export interface CreateSchoolInput {
  name: string;
  school_type: string;
  region: string;
  city: string;
  official_email: string;
  phone: string;
  slug: string;
  admin: { full_name: string; email: string; phone: string };
  send_invitation: boolean;
  subscription: {
    plan: string;
    estimated_students: number;
    starts_on: string;
    trial_days: number;
    discount: string;
  };
  database_server?: string;
  seed_defaults: boolean;
  allowed_modules: string[];
  onboarding_request: string | null;
  draft: boolean;
}

export function useCreateSchool() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSchoolInput) =>
      api.post(`${CONSOLE}/schools/`, input, { schema: schoolDetailSchema }),
    onSuccess: (school) => {
      client.setQueryData(schoolKeys.school(school.id), school);
      void client.invalidateQueries({ queryKey: [...schoolKeys.all, "list"] });
      void client.invalidateQueries({ queryKey: ["console", "onboarding"] });
    },
  });
}

function useRefreshSchool(id: string) {
  const client = useQueryClient();
  return (school?: SchoolDetail) => {
    if (school) client.setQueryData(schoolKeys.school(id), school);
    void client.invalidateQueries({ queryKey: schoolKeys.school(id) });
    void client.invalidateQueries({ queryKey: [...schoolKeys.all, "list"] });
    void client.invalidateQueries({ queryKey: ["console", "overview"] });
  };
}

export function useStartProvisioning(id: string) {
  const client = useQueryClient();
  const refresh = useRefreshSchool(id);
  return useMutation({
    mutationFn: () =>
      api.post(`${CONSOLE}/schools/${id}/provision/`, undefined, { schema: provisioningSchema }),
    onSuccess: (run) => {
      client.setQueryData(schoolKeys.provisioning(id), run);
      refresh();
    },
  });
}

export interface SchoolChanges {
  name?: string;
  school_type?: string;
  region?: string;
  city?: string;
  official_email?: string;
  phone?: string;
  allowed_modules?: string[];
}

export function useUpdateSchool(id: string) {
  const refresh = useRefreshSchool(id);
  return useMutation({
    mutationFn: (changes: SchoolChanges) =>
      api.patch(`${CONSOLE}/schools/${id}/`, changes, { schema: schoolDetailSchema }),
    onSuccess: refresh,
  });
}

export const SUSPEND_REASONS = [
  { value: "unpaid", label: "Unpaid subscription" },
  { value: "school_requested", label: "School requested it" },
  { value: "terms_breach", label: "Terms of service breach" },
  { value: "other", label: "Other" },
] as const;

export interface SuspendInput {
  reason: (typeof SUSPEND_REASONS)[number]["value"];
  message: string;
  until: string | null;
  confirm_slug: string;
  notify: boolean;
}

export function useSuspendSchool(id: string) {
  const refresh = useRefreshSchool(id);
  return useMutation({
    mutationFn: (input: SuspendInput) =>
      api.post(`${CONSOLE}/schools/${id}/suspend/`, input, {
        schema: schoolDetailSchema.extend({ signed_out_sessions: z.number().optional() }),
      }),
    onSuccess: refresh,
  });
}

export function useReactivateSchool(id: string) {
  const refresh = useRefreshSchool(id);
  return useMutation({
    mutationFn: () =>
      api.post(`${CONSOLE}/schools/${id}/reactivate/`, undefined, { schema: schoolDetailSchema }),
    onSuccess: refresh,
  });
}

export function useRunMigration(id: string) {
  const refresh = useRefreshSchool(id);
  return useMutation({
    mutationFn: () => api.post(`${CONSOLE}/schools/${id}/run-migration/`),
    onSuccess: () => refresh(),
  });
}

export function useBackupNow(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`${CONSOLE}/backups/`, { school: id }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: schoolKeys.backups(id) });
    },
  });
}
