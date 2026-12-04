"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

const BASE = `${CONSOLE}/team`;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const memberSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  email: z.string(),
  role: z.string(),
  role_label: z.string(),
  can_do: text,
  two_step_enabled: z.boolean(),
  is_active: z.boolean(),
  locked: z.boolean(),
  last_active_at: z.string().nullable(),
});

export type Member = z.infer<typeof memberSchema>;

const invitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string(),
  role_label: z.string(),
  invited_by: text,
  created_at: z.string(),
  expires_at: z.string(),
  expired: z.boolean(),
});

export type Invitation = z.infer<typeof invitationSchema>;

const roleSchema = z.object({ role: z.string(), label: z.string(), can_do: text });

export type Role = z.infer<typeof roleSchema>;

const teamSchema = z.object({
  members: z.array(memberSchema),
  invitations: z.array(invitationSchema),
  roles: z.array(roleSchema),
});

export type Team = z.infer<typeof teamSchema>;

export const teamKeys = { all: ["console", "team"] as const };

/** Team changes are audited, and the audit log may be open in another tab. */
function useRefreshTeam() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: teamKeys.all });
    void client.invalidateQueries({ queryKey: ["console", "audit-log"] });
  };
}

export function useTeam() {
  return useQuery({
    queryKey: teamKeys.all,
    queryFn: ({ signal }) => api.get(`${BASE}/`, { schema: teamSchema, signal }),
  });
}

export function useChangeRole(memberId: string) {
  const refresh = useRefreshTeam();
  return useMutation({
    mutationFn: (role: string) =>
      api.patch(`${BASE}/${memberId}/`, { role }, { schema: memberSchema }),
    onSuccess: refresh,
  });
}

export type MemberAction = "deactivate" | "reactivate" | "unlock" | "reset-two-step";

export function useMemberAction(memberId: string, action: MemberAction) {
  const refresh = useRefreshTeam();
  return useMutation({
    mutationFn: () =>
      api.post(`${BASE}/${memberId}/${action}/`, undefined, { schema: memberSchema }),
    onSuccess: refresh,
  });
}

export interface InviteInput {
  full_name: string;
  email: string;
  role: string;
}

export function useInvite() {
  const refresh = useRefreshTeam();
  return useMutation({
    mutationFn: (input: InviteInput) =>
      api.post(`${BASE}/invitations/`, input, { schema: invitationSchema }),
    onSuccess: refresh,
  });
}

export function useResendInvitation() {
  const refresh = useRefreshTeam();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`${BASE}/invitations/${id}/resend/`, undefined, { schema: invitationSchema }),
    onSuccess: refresh,
  });
}

export function useRevokeInvitation() {
  const refresh = useRefreshTeam();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${BASE}/invitations/${id}/`),
    onSuccess: refresh,
  });
}
