"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const settingsSchema = z.object({
  company_name: text,
  company_tin: text,
  support_phone: text,
  support_email: text,
  onboarding_alert_emails: z.array(z.string()).default([]),
  custom_domains_enabled: z.boolean(),
  support_sign_in_requires_school_approval: z.boolean(),
  support_sign_in_super_admin_only: z.boolean(),
  require_two_step_for_school_admins: z.boolean(),
  lockout_threshold: z.number().int(),
  /** Chosen in the API's environment variables on Render, so shown but not changed here. */
  messaging: z.object({
    sms_provider: text,
    sms_sender_id: text,
    email_provider: text,
    from_address: text,
  }),
  domains: z.object({
    base_domain: text,
    reserved_subdomains: z.array(z.string()).default([]),
  }),
  updated_at: z.string().nullable().optional(),
  updated_by: z.string().nullable().optional(),
});

export type PlatformSettings = z.infer<typeof settingsSchema>;

/** The fields PATCH settings/ accepts. */
export type SettingsChanges = Partial<
  Pick<
    PlatformSettings,
    | "company_name"
    | "company_tin"
    | "support_phone"
    | "support_email"
    | "onboarding_alert_emails"
    | "custom_domains_enabled"
    | "support_sign_in_requires_school_approval"
    | "support_sign_in_super_admin_only"
    | "require_two_step_for_school_admins"
    | "lockout_threshold"
  >
>;

const backupStatusSchema = z.object({
  configured: z.boolean(),
  storage: text,
  last_night: z.object({
    started_at: z.string().nullable(),
    succeeded: z.number(),
    failed: z.number(),
    running: z.number(),
  }),
  last_drill: z
    .object({
      status: z.string(),
      status_label: text,
      started_at: z.string().nullable(),
      school: z.object({ id: z.string(), name: z.string() }).nullable(),
    })
    .nullable(),
});

export type BackupStatus = z.infer<typeof backupStatusSchema>;

export const settingsKeys = {
  settings: ["console", "settings"] as const,
  backups: ["console", "backups", "status"] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: settingsKeys.settings,
    queryFn: ({ signal }) => api.get(`${CONSOLE}/settings/`, { schema: settingsSchema, signal }),
  });
}

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: SettingsChanges) =>
      api.patch(`${CONSOLE}/settings/`, changes, { schema: settingsSchema }),
    onSuccess: (saved) => {
      client.setQueryData(settingsKeys.settings, saved);
      void client.invalidateQueries({ queryKey: ["console", "audit-log"] });
    },
  });
}

/** Backups need databases.manage; the settings page only reads them. */
export function useBackupStatus(enabled: boolean) {
  return useQuery({
    queryKey: settingsKeys.backups,
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/backups/status/`, { schema: backupStatusSchema, signal }),
    enabled,
  });
}
