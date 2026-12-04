"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { brandQueryKey } from "@/features/school/api";
import { meQueryKey } from "@/features/auth/session";
import { api } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** The setup wizard's API (backend apps/school/views.py, apps/academics/views.py). */
const SETUP = "v1/setup";
/** Settings → General shows "has a logo" too (features/settings/api.ts). */
const SETTINGS_GENERAL = ["school", "settings", "general"] as const;
const ACADEMICS = "v1/academics";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

// --- schemas ------------------------------------------------------------------------------------

export const stateSchema = z.object({
  launched: z.boolean(),
  launched_at: z.string().nullable(),
  current_step: z.string(),
  steps: z.array(
    z.object({
      key: z.string(),
      number: z.number(),
      label: z.string(),
      hint: text,
      done: z.boolean(),
    }),
  ),
});

export type SetupState = z.infer<typeof stateSchema>;

export const profileSchema = z.object({
  name: text,
  short_name: text,
  school_type: text,
  ownership: text,
  motto: text,
  year_founded: z.number().nullable(),
  email: text,
  phone: text,
  phone_display: text,
  website: text,
  region: text,
  city: text,
  digital_address: text,
  street_address: text,
  primary_colour: text,
  accent_colour: text,
  report_footer: text,
  time_zone: text,
  date_format: text,
  sms_sender_name: text,
  has_logo: z.boolean(),
});

export type SchoolProfile = z.infer<typeof profileSchema>;

const termSchema = z.object({
  id: z.string(),
  number: z.number(),
  name: z.string(),
  starts_on: z.string(),
  ends_on: z.string(),
  break_starts_on: z.string().nullable(),
  break_ends_on: z.string().nullable(),
  /** Set once the term is closed (06/12): its attendance and results are locked. */
  closed_at: text,
});

export const yearSchema = z.object({
  id: z.string(),
  name: z.string(),
  short_name: text,
  starts_on: z.string(),
  ends_on: z.string(),
  status: z.string(),
  status_label: text,
  structure: text,
  students: z.number().default(0),
  terms: z.array(termSchema),
});

export type AcademicYear = z.infer<typeof yearSchema>;

const bandSchema = z.object({
  grade: z.string(),
  low: z.number(),
  high: z.number(),
  interpretation: text,
  remark: text,
});

export type Band = z.infer<typeof bandSchema>;

const scaleSchema = z.object({
  id: z.string(),
  name: z.string(),
  template: text,
  class_score_weight: z.number(),
  exam_weight: z.number(),
  bands: z.array(bandSchema),
});

const presetSchema = z.object({
  template: z.string(),
  name: z.string(),
  class_score_weight: z.number(),
  exam_weight: z.number(),
  bands: z.array(bandSchema),
});

export type GradingPreset = z.infer<typeof presetSchema>;

const yearStepSchema = z.object({
  year: yearSchema.nullable(),
  grading: scaleSchema.nullable(),
  presets: z.array(presetSchema),
  suggested_preset: z.string().default("ges_basic"),
});

export type YearStep = z.infer<typeof yearStepSchema>;

export const modulesSchema = z.object({
  core: z.array(z.string()),
  optional: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      badge: text,
      description: text,
      adds: text,
      roles: z.array(z.string()).default([]),
      enabled: z.boolean(),
    }),
  ),
  enabled_count: z.number(),
  optional_count: z.number(),
});

export type ModuleState = z.infer<typeof modulesSchema>;

const personSchema = z.object({ id: z.string(), full_name: z.string(), initials: text }).nullable();

const levelSchema = z.object({
  id: z.string(),
  name: z.string(),
  stage: text,
  group: z.string(),
  group_label: text,
  position: z.number(),
  default_capacity: z.number(),
  classes: z.array(
    z.object({
      id: z.string(),
      section: z.string(),
      name: z.string(),
      room: text,
      capacity: z.number(),
      class_teacher: personSchema,
    }),
  ),
});

export type GradeLevel = z.infer<typeof levelSchema>;

const summarySchema = z.object({
  grade_levels: z.number(),
  classes: z.number(),
  capacity: z.number(),
  departments: z.number(),
  sentence: z.string(),
});

const classesStepSchema = z.object({
  levels: z.array(levelSchema),
  departments: z.array(z.object({ id: z.string(), name: z.string() })),
  department_suggestions: z.array(z.string()).default([]),
  summary: summarySchema,
  templates: z.array(z.object({ key: z.string(), label: z.string() })),
  suggested_template: text,
});

export type ClassesStep = z.infer<typeof classesStepSchema>;

const teamStepSchema = z.object({
  rows: z.array(
    z.object({ full_name: z.string(), identifier: z.string(), role: z.string(), display: text }),
  ),
  roles: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      description: text,
      module: z.string().nullable(),
    }),
  ),
});

export type TeamStep = z.infer<typeof teamStepSchema>;

const money = z.union([z.string(), z.number()]).transform(String);

const reviewSchema = z.object({
  profile: z.object({
    name: text,
    short_name: text,
    type: text,
    ownership: text,
    place: text,
    logo: z.boolean(),
  }),
  academic_year: z.object({
    name: z.string().nullable(),
    terms: z.number(),
    first_term: z
      .object({ name: z.string(), starts_on: z.string(), ends_on: z.string() })
      .nullable(),
    grading: z
      .object({ name: z.string(), class_score_weight: z.number(), exam_weight: z.number() })
      .nullable(),
  }),
  modules: z.object({ core: z.number(), on: z.array(z.string()), off: z.array(z.string()) }),
  classes: summarySchema,
  team: z.object({ invitations: z.number(), roles: z.array(z.string()) }),
  subscription: z
    .object({
      plan: z.string(),
      price_per_student: money,
      per: z.string(),
      status: text,
      trial_ends_on: z.string().nullable(),
      renews_on: z.string().nullable(),
    })
    .nullable(),
  problems: z.array(z.object({ step: z.string(), detail: z.string() })),
});

export type Review = z.infer<typeof reviewSchema>;

const launchSchema = z.object({
  launched_at: z.string(),
  invitations: z.array(
    z.object({ full_name: z.string(), ok: z.boolean(), error: text.optional() }),
  ),
  redirect_to: z.string(),
});

export type LaunchResult = z.infer<typeof launchSchema>;

// --- keys and refreshing ----------------------------------------------------------------------

export const setupKeys = {
  all: ["school", "setup"] as const,
  state: ["school", "setup", "state"] as const,
  profile: ["school", "setup", "profile"] as const,
  year: ["school", "setup", "year"] as const,
  modules: ["school", "setup", "modules"] as const,
  classes: ["school", "setup", "classes"] as const,
  team: ["school", "setup", "team"] as const,
  review: ["school", "setup", "review"] as const,
};

/** A step's save also ticks it off and may change the header, sidebar or brand. */
function useAfterSave() {
  const client = useQueryClient();
  return (extra: readonly (readonly unknown[])[] = []) => {
    void client.invalidateQueries({ queryKey: setupKeys.state });
    void client.invalidateQueries({ queryKey: setupKeys.review });
    for (const key of extra) void client.invalidateQueries({ queryKey: key });
  };
}

// --- queries ----------------------------------------------------------------------------------

export function useSetupState() {
  return useQuery({
    queryKey: setupKeys.state,
    queryFn: ({ signal }) => api.get(`${SETUP}/`, { schema: stateSchema, signal }),
  });
}

export function useProfileStep() {
  return useQuery({
    queryKey: setupKeys.profile,
    queryFn: ({ signal }) => api.get(`${SETUP}/profile/`, { schema: profileSchema, signal }),
  });
}

export function useYearStep() {
  return useQuery({
    queryKey: setupKeys.year,
    queryFn: ({ signal }) => api.get(`${SETUP}/academic-year/`, { schema: yearStepSchema, signal }),
  });
}

export function useModulesStep() {
  return useQuery({
    queryKey: setupKeys.modules,
    queryFn: ({ signal }) => api.get(`${SETUP}/modules/`, { schema: modulesSchema, signal }),
  });
}

export function useClassesStep() {
  return useQuery({
    queryKey: setupKeys.classes,
    queryFn: ({ signal }) => api.get(`${SETUP}/classes/`, { schema: classesStepSchema, signal }),
  });
}

export function useTeamStep() {
  return useQuery({
    queryKey: setupKeys.team,
    queryFn: ({ signal }) => api.get(`${SETUP}/team/`, { schema: teamStepSchema, signal }),
  });
}

export function useReview() {
  return useQuery({
    queryKey: setupKeys.review,
    queryFn: ({ signal }) => api.get(`${SETUP}/review/`, { schema: reviewSchema, signal }),
  });
}

// --- saving the steps -----------------------------------------------------------------------------

export function useSaveProfile() {
  const after = useAfterSave();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.put(`${SETUP}/profile/`, body, { schema: profileSchema }),
    onSuccess: (saved) => {
      client.setQueryData(setupKeys.profile, saved);
      after([brandQueryKey, meQueryKey]);
    },
  });
}

const logoSchema = z.object({ url: z.string(), version: z.string() });

export function useUploadLogo() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("logo", file);
      return postForm("v1/settings/logo/", form, logoSchema);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: brandQueryKey });
      void client.invalidateQueries({ queryKey: setupKeys.profile });
      void client.invalidateQueries({ queryKey: SETTINGS_GENERAL });
    },
  });
}

export function useRemoveLogo() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete("v1/settings/logo/"),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: brandQueryKey });
      void client.invalidateQueries({ queryKey: setupKeys.profile });
      void client.invalidateQueries({ queryKey: SETTINGS_GENERAL });
    },
  });
}

export function useSaveYear() {
  const after = useAfterSave();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.put(`${SETUP}/academic-year/`, body, { schema: yearStepSchema }),
    onSuccess: (saved) => {
      client.setQueryData(setupKeys.year, saved);
      after([meQueryKey]);
    },
  });
}

export function useSaveModules() {
  const after = useAfterSave();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { enabled: string[]; draft?: boolean }) =>
      api.put(`${SETUP}/modules/`, body, { schema: modulesSchema }),
    onSuccess: (saved) => {
      client.setQueryData(setupKeys.modules, saved);
      // Turning a module on or off changes the menus, permissions and team roles.
      after([meQueryKey, setupKeys.team]);
    },
  });
}

/** Templates, levels and sections save at once (03/06), so the step's data is refreshed. */
function useRefreshClasses() {
  const client = useQueryClient();
  const after = useAfterSave();
  return () => {
    void client.invalidateQueries({ queryKey: setupKeys.classes });
    after();
  };
}

export function useApplyTemplate() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (template: string) => api.post(`${ACADEMICS}/levels/template/`, { template }),
    onSuccess: refresh,
  });
}

export interface LevelInput {
  name: string;
  stage?: string;
  group?: string;
  default_capacity?: number;
  sections?: string[];
  apply_capacity_to_classes?: boolean;
}

export function useAddLevel() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (input: LevelInput) => api.post(`${ACADEMICS}/levels/`, input),
    onSuccess: refresh,
  });
}

export function useUpdateLevel() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<LevelInput> & { id: string }) =>
      api.patch(`${ACADEMICS}/levels/${id}/`, input),
    onSuccess: refresh,
  });
}

export function useDeleteLevel() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/levels/${id}/`),
    onSuccess: refresh,
  });
}

export function useReorderLevels() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (ids: string[]) => api.post(`${ACADEMICS}/levels/reorder/`, { ids }),
    onSuccess: refresh,
  });
}

export function useAddSection() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (input: { level: string; section: string; capacity?: number }) =>
      api.post(`${ACADEMICS}/classes/`, input),
    onSuccess: refresh,
  });
}

export function useDeleteSection() {
  const refresh = useRefreshClasses();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/classes/${id}/`),
    onSuccess: refresh,
  });
}

export function useSaveClasses() {
  const after = useAfterSave();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { departments: string[]; draft?: boolean }) =>
      api.put(`${SETUP}/classes/`, body, { schema: classesStepSchema }),
    onSuccess: (saved) => {
      client.setQueryData(setupKeys.classes, saved);
      after();
    },
  });
}

export function useSaveTeam() {
  const after = useAfterSave();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      rows: { full_name: string; identifier: string; role: string }[];
      draft?: boolean;
    }) => api.put(`${SETUP}/team/`, body, { schema: teamStepSchema }),
    onSuccess: (saved) => {
      client.setQueryData(setupKeys.team, saved);
      after();
    },
  });
}

/**
 * Launching. The session isn't refreshed here: the review step shows who was invited first,
 * and refreshes it on the way to the dashboard (the setup pages close once it says launched).
 */
export function useLaunch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`${SETUP}/launch/`, { confirm: true }, { schema: launchSchema }),
    // Something still missing: the review's list of problems is the place to see it.
    onError: () => void client.invalidateQueries({ queryKey: setupKeys.review }),
  });
}
