"use client";

import { paginated, type QueryParams } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { meQueryKey } from "@/features/auth/session";
import { brandQueryKey } from "@/features/school/api";
import { modulesSchema, profileSchema, setupKeys } from "@/features/setup/api";
import { api } from "@/lib/api";

/** Settings (09/01–04, 11): backend apps/school/views.py and apps/access/views.py. */
const SETTINGS = "v1/settings";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const settingsKeys = {
  all: ["school", "settings"] as const,
  general: ["school", "settings", "general"] as const,
  modules: ["school", "settings", "modules"] as const,
  users: ["school", "settings", "users"] as const,
  userList: (query: QueryParams) => ["school", "settings", "users", "list", query] as const,
  userStats: ["school", "settings", "users", "stats"] as const,
  roles: ["school", "settings", "roles"] as const,
  catalogue: ["school", "settings", "roles", "catalogue"] as const,
};

// --- General (09/02) --------------------------------------------------------------------------

export function useGeneral() {
  return useQuery({
    queryKey: settingsKeys.general,
    queryFn: ({ signal }) => api.get(`${SETTINGS}/general/`, { schema: profileSchema, signal }),
  });
}

export function useSaveGeneral() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: Record<string, unknown>) =>
      api.patch(`${SETTINGS}/general/`, changes, { schema: profileSchema }),
    onSuccess: (saved) => {
      client.setQueryData(settingsKeys.general, saved);
      // The name and logo show in the sidebar and on the sign-in pages.
      void client.invalidateQueries({ queryKey: brandQueryKey });
      void client.invalidateQueries({ queryKey: meQueryKey });
      void client.invalidateQueries({ queryKey: setupKeys.profile });
    },
  });
}

// --- Modules (09/01) --------------------------------------------------------------------------

export function useModules() {
  return useQuery({
    queryKey: settingsKeys.modules,
    queryFn: ({ signal }) => api.get(`${SETTINGS}/modules/`, { schema: modulesSchema, signal }),
  });
}

export function useSaveModules() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (enabled: string[]) =>
      api.put(`${SETTINGS}/modules/`, { enabled }, { schema: modulesSchema }),
    onSuccess: (saved) => {
      client.setQueryData(settingsKeys.modules, saved);
      // Menus, permissions and the roles' "module off" all follow the change.
      void client.invalidateQueries({ queryKey: meQueryKey });
      void client.invalidateQueries({ queryKey: settingsKeys.roles });
      void client.invalidateQueries({ queryKey: setupKeys.modules });
    },
  });
}

// --- Users (09/03) ----------------------------------------------------------------------------

export const userSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  initials: text,
  email: text,
  phone: text,
  contact: text,
  role: z.object({ key: z.string(), name: z.string() }),
  last_active_at: z.string().nullable(),
  two_step: z.boolean(),
  status: z.enum(["invited", "active", "suspended"]),
  status_label: text,
  created_at: z.string().nullable().optional(),
  joined_at: z.string().nullable().optional(),
  suspended_at: z.string().nullable().optional(),
  suspension_reason: text,
});

export type SchoolUser = z.infer<typeof userSchema>;

const userPageSchema = paginated(userSchema);

const statsSchema = z.object({
  users: z.number(),
  active_this_week: z.number(),
  pending_invites: z.number(),
  two_step_percent: z.number(),
});

export type UserStats = z.infer<typeof statsSchema>;

export function useUsers(query: QueryParams) {
  return useQuery({
    queryKey: settingsKeys.userList(query),
    queryFn: ({ signal }) =>
      api.get(`${SETTINGS}/users/`, { query, schema: userPageSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useUserStats() {
  return useQuery({
    queryKey: settingsKeys.userStats,
    queryFn: ({ signal }) => api.get(`${SETTINGS}/users/stats/`, { schema: statsSchema, signal }),
  });
}

/** After any change to people: the list, the figures and the roles' user counts. */
function useRefreshUsers() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: settingsKeys.users });
    void client.invalidateQueries({ queryKey: settingsKeys.roles });
  };
}

export interface InviteInput {
  full_name: string;
  identifier: string;
  role: string;
  send_email: boolean;
  send_sms: boolean;
  require_two_step: boolean;
}

export function useInvite() {
  const refresh = useRefreshUsers();
  return useMutation({
    mutationFn: (input: InviteInput) =>
      api.post(`${SETTINGS}/users/invitations/`, input, { schema: userSchema }),
    onSuccess: refresh,
  });
}

const bulkInviteSchema = z.object({
  invited: z.number(),
  failed: z.number(),
  results: z.array(
    z.object({ row: z.number(), ok: z.boolean(), id: text.optional(), error: text.optional() }),
  ),
});

export type BulkInviteResult = z.infer<typeof bulkInviteSchema>;

export interface BulkInviteInput {
  rows: { full_name: string; identifier: string; role: string }[];
  role: string;
  send_email: boolean;
  send_sms: boolean;
  require_two_step: boolean;
}

export function useBulkInvite() {
  const refresh = useRefreshUsers();
  return useMutation({
    mutationFn: (input: BulkInviteInput) =>
      api.post(`${SETTINGS}/users/invitations/bulk/`, input, { schema: bulkInviteSchema }),
    onSuccess: refresh,
  });
}

export function useChangeUserRole() {
  const refresh = useRefreshUsers();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      api.patch(`${SETTINGS}/users/${id}/`, { role }, { schema: userSchema }),
    onSuccess: refresh,
  });
}

export type UserAction =
  "suspend" | "reactivate" | "reset-password" | "reset-two-step" | "resend-invitation";

const actionSchema = userSchema.extend({ sent_by: text.optional() });

export function useUserAction() {
  const refresh = useRefreshUsers();
  return useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: UserAction; reason?: string }) =>
      api.post(
        `${SETTINGS}/users/${id}/${action}/`,
        action === "suspend" ? { reason: reason ?? "" } : {},
        { schema: actionSchema },
      ),
    onSuccess: refresh,
  });
}

export type BulkAction = "suspend" | "reactivate" | "reset_password" | "resend_invitation";

const bulkActionSchema = z.object({
  done: z.number(),
  results: z.array(z.object({ id: z.string(), ok: z.boolean(), error: text.optional() })),
});

export type BulkActionResult = z.infer<typeof bulkActionSchema>;

export function useBulkUserAction() {
  const refresh = useRefreshUsers();
  return useMutation({
    mutationFn: (input: { action: BulkAction; ids: string[] }) =>
      api.post(`${SETTINGS}/users/bulk/`, input, { schema: bulkActionSchema }),
    onSuccess: refresh,
  });
}

// --- Roles & permissions (09/04) ----------------------------------------------------------------

export const roleSchema = z.object({
  key: z.string(),
  name: z.string(),
  description: text,
  data_scope: z.string(),
  data_scope_label: text,
  kind: z.string(),
  module: text,
  module_enabled: z.boolean(),
  is_system: z.boolean(),
  is_protected: z.boolean(),
  requires_two_step: z.boolean().default(false),
  /** KenteEdu requires two-step for this role at every school (G4): the switch stays on. */
  two_step_forced: z.boolean().default(false),
  permissions: z.record(z.string(), z.array(z.string())),
  users: z.number().default(0),
});

export type Role = z.infer<typeof roleSchema>;

const catalogueSchema = z.object({
  actions: z.array(z.object({ key: z.string(), label: z.string() })),
  modules: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      group: z.string(),
      actions: z.array(z.string()),
      optional: z.string().nullable(),
      enabled: z.boolean(),
    }),
  ),
  data_scopes: z.array(z.object({ key: z.string(), label: z.string() })),
  kinds: z.array(z.string()),
});

export type Catalogue = z.infer<typeof catalogueSchema>;
export type CatalogueModule = Catalogue["modules"][number];

export function useRoles(enabled = true) {
  return useQuery({
    queryKey: settingsKeys.roles,
    queryFn: ({ signal }) => api.get(`${SETTINGS}/roles/`, { schema: z.array(roleSchema), signal }),
    enabled,
  });
}

export function useCatalogue() {
  return useQuery({
    queryKey: settingsKeys.catalogue,
    queryFn: ({ signal }) =>
      api.get(`${SETTINGS}/roles/catalogue/`, { schema: catalogueSchema, signal }),
  });
}

/** Saving a role changes what people with it can do, so the session is refreshed too. */
function useRefreshRoles() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: settingsKeys.roles });
    void client.invalidateQueries({ queryKey: meQueryKey });
  };
}

export function useCreateRole() {
  const refresh = useRefreshRoles();
  return useMutation({
    mutationFn: (input: { name: string; copy_from?: string; description?: string }) =>
      api.post(`${SETTINGS}/roles/`, input, { schema: roleSchema }),
    onSuccess: refresh,
  });
}

export interface RoleChanges {
  name?: string;
  data_scope?: string;
  requires_two_step?: boolean;
  permissions?: Record<string, string[]>;
}

export function useSaveRole() {
  const refresh = useRefreshRoles();
  return useMutation({
    mutationFn: ({ key, ...changes }: RoleChanges & { key: string }) =>
      api.patch(`${SETTINGS}/roles/${key}/`, changes, { schema: roleSchema }),
    onSuccess: refresh,
  });
}

export function useDeleteRole() {
  const refresh = useRefreshRoles();
  return useMutation({
    mutationFn: (key: string) => api.delete(`${SETTINGS}/roles/${key}/`),
    onSuccess: refresh,
  });
}
