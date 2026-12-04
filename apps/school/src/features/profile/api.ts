"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ME } from "@/features/auth/api";
import {
  accountSchema,
  codeSentSchema,
  twoStepStateSchema,
  type TwoStepState,
} from "@/features/auth/schemas";
import { meQueryKey } from "@/features/auth/session";
import { api } from "@/lib/api";

const deviceSchema = z.object({
  id: z.number(),
  label: z
    .string()
    .nullish()
    .transform((value) => value || "Unknown device"),
  ip_address: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  method: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  created_at: z.string(),
  last_seen_at: z.string(),
  this_device: z.boolean(),
});

export type Device = z.infer<typeof deviceSchema>;

export const profileKeys = {
  devices: ["school", "me", "devices"] as const,
};

/** The account is GET me/; a change to two-step or the profile updates it in place. */
function useUpdateMe() {
  const client = useQueryClient();
  return {
    setTwoStep: (two_step: TwoStepState) =>
      client.setQueryData(meQueryKey, (current: z.infer<typeof accountSchema> | undefined) =>
        current ? { ...current, two_step } : current,
      ),
    setAccount: (account: z.infer<typeof accountSchema>) =>
      client.setQueryData(meQueryKey, account),
  };
}

export interface ProfileChanges {
  full_name?: string;
  display_title?: string;
  email?: string;
  phone?: string;
  current_password?: string;
}

export function useSaveProfile() {
  const { setAccount } = useUpdateMe();
  return useMutation({
    mutationFn: (changes: ProfileChanges) =>
      api.patch(`${ME}/profile/`, changes, { schema: accountSchema }),
    onSuccess: setAccount,
  });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (values: {
      current_password: string;
      new_password: string;
      confirm_password: string;
    }) => api.post(`${ME}/password/`, values),
    onSuccess: () => {
      // Other devices were signed out, and "password last changed" moved.
      void client.invalidateQueries({ queryKey: profileKeys.devices });
      void client.invalidateQueries({ queryKey: meQueryKey });
    },
  });
}

// --- two-step ------------------------------------------------------------------------------------

export function useStartSms() {
  return useMutation({
    mutationFn: () => api.post(`${ME}/two-step/sms/start/`, undefined, { schema: codeSentSchema }),
  });
}

export function useConfirmSms() {
  const { setTwoStep } = useUpdateMe();
  return useMutation({
    mutationFn: (code: string) =>
      api.post(`${ME}/two-step/sms/confirm/`, { code }, { schema: twoStepStateSchema }),
    onSuccess: setTwoStep,
  });
}

const authenticatorSchema = z.object({ secret: z.string(), otpauth_uri: z.string() });

export type AuthenticatorSetup = z.infer<typeof authenticatorSchema>;

export function useStartAuthenticator() {
  return useMutation({
    mutationFn: () =>
      api.post(`${ME}/two-step/authenticator/start/`, undefined, { schema: authenticatorSchema }),
  });
}

export function useConfirmAuthenticator() {
  const { setTwoStep } = useUpdateMe();
  return useMutation({
    mutationFn: (code: string) =>
      api.post(`${ME}/two-step/authenticator/confirm/`, { code }, { schema: twoStepStateSchema }),
    onSuccess: setTwoStep,
  });
}

export function useDisableTwoStep() {
  const { setTwoStep } = useUpdateMe();
  return useMutation({
    mutationFn: (currentPassword: string) =>
      api.post(
        `${ME}/two-step/disable/`,
        { current_password: currentPassword },
        { schema: twoStepStateSchema },
      ),
    onSuccess: setTwoStep,
  });
}

// --- devices -------------------------------------------------------------------------------------

export function useDevices() {
  return useQuery({
    queryKey: profileKeys.devices,
    queryFn: ({ signal }) => api.get(`${ME}/devices/`, { schema: z.array(deviceSchema), signal }),
  });
}

export function useSignOutDevice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`${ME}/devices/${id}/`),
    onSuccess: () => void client.invalidateQueries({ queryKey: profileKeys.devices }),
  });
}

export function useSignOutOthers() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post(`${ME}/devices/sign-out-others/`, undefined, {
        schema: z.object({ signed_out: z.number() }),
      }),
    onSuccess: () => void client.invalidateQueries({ queryKey: profileKeys.devices }),
  });
}
