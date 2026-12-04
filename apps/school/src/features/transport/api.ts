"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Transport: backend apps/transport/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

const person = z.object({ id: z.string(), full_name: z.string(), phone: text });

export const vehicleSchema = z.object({
  id: z.string(),
  name: z.string(),
  registration: text,
  capacity: z.number(),
  notes: text,
  active: z.boolean(),
});

export type Vehicle = z.infer<typeof vehicleSchema>;

export const stopSchema = z.object({
  id: z.string(),
  name: z.string(),
  pickup_at: z.string().nullable(),
  dropoff_at: z.string().nullable(),
});

export type Stop = z.infer<typeof stopSchema>;

export const routeSchema = z.object({
  id: z.string(),
  name: z.string(),
  vehicle: vehicleSchema.nullable(),
  driver: person.nullable(),
  attendant: person.nullable(),
  fare: z.string().nullable(),
  one_way_fare: z.string().nullable(),
  notes: text,
  active: z.boolean(),
  riders: z.number().nullable(),
  stops: z.array(stopSchema).optional(),
  crew: z.boolean().optional(),
});

export type Route = z.infer<typeof routeSchema>;

export const riderSchema = z.object({
  id: z.string(),
  student: z.object({
    id: z.string(),
    full_name: z.string(),
    admission_number: text,
    class_name: text,
  }),
  route: ref,
  stop: stopSchema.nullable(),
  direction: z.string(),
  direction_label: text,
  starts_on: z.string(),
  ends_on: z.string().nullable(),
});

export type Rider = z.infer<typeof riderSchema>;

const overviewSchema = z.object({
  manages: z.boolean(),
  summary: z
    .object({ routes: z.number(), vehicles: z.number(), riders: z.number(), seats: z.number() })
    .nullable(),
  routes: z.array(routeSchema),
  vehicles: z.array(vehicleSchema),
  staff: z.array(person),
});

export type TransportOverview = z.infer<typeof overviewSchema>;

const routeDetailSchema = routeSchema.extend({
  rider_list: z.array(riderSchema),
  crew: z.boolean(),
});

export type RouteDetail = z.infer<typeof routeDetailSchema>;

const registerSchema = z.object({
  route: routeSchema,
  date: z.string(),
  trip: z.string(),
  submitted_at: z.string().nullable(),
  riders: z.array(riderSchema.extend({ boarded: z.boolean().nullable() })),
});

export type BoardingSheet = z.infer<typeof registerSchema>;

const familySchema = z.object({
  results: z.array(
    riderSchema.extend({
      route_detail: routeSchema,
      today: z.object({ morning: z.boolean().nullable(), afternoon: z.boolean().nullable() }),
    }),
  ),
});

export const transportKeys = {
  all: ["school", "transport"] as const,
  overview: ["school", "transport", "overview"] as const,
  route: (id: string) => ["school", "transport", "route", id] as const,
  riders: (query: Record<string, string | undefined>) =>
    ["school", "transport", "riders", query] as const,
  register: (id: string, trip: string, date: string) =>
    ["school", "transport", "register", id, trip, date] as const,
  mine: ["school", "transport", "mine"] as const,
};

export function useTransport() {
  return useQuery({
    queryKey: transportKeys.overview,
    queryFn: ({ signal }) => api.get("v1/transport/", { schema: overviewSchema, signal }),
  });
}

export function useRoute(id: string, enabled = true) {
  return useQuery({
    queryKey: transportKeys.route(id),
    queryFn: ({ signal }) =>
      api.get(`v1/transport/routes/${id}/`, { schema: routeDetailSchema, signal }),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useRiders(query: Record<string, string | undefined>, enabled = true) {
  return useQuery({
    queryKey: transportKeys.riders(query),
    queryFn: ({ signal }) =>
      api.get("v1/transport/riders/", { query, schema: paginated(riderSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRegister(id: string, trip: string, date: string) {
  return useQuery({
    queryKey: transportKeys.register(id, trip, date),
    queryFn: ({ signal }) =>
      api.get(`v1/transport/routes/${id}/register/`, {
        query: { trip, date: date || undefined },
        schema: registerSchema,
        signal,
      }),
    retry: false,
  });
}

export function useMyRides(enabled: boolean) {
  return useQuery({
    queryKey: transportKeys.mine,
    queryFn: ({ signal }) => api.get("v1/transport/mine/", { schema: familySchema, signal }),
    enabled,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: transportKeys.all });
}

export function useSaveVehicle() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/transport/vehicles/${id}/`, body, { schema: vehicleSchema })
        : api.post("v1/transport/vehicles/", body, { schema: vehicleSchema }),
    onSuccess: after,
  });
}

export function useDeleteVehicle() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/transport/vehicles/${id}/`),
    onSuccess: after,
  });
}

export function useSaveRoute() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/transport/routes/${id}/`, body, { schema: routeSchema })
        : api.post("v1/transport/routes/", body, { schema: routeSchema }),
    onSuccess: after,
  });
}

export function useDeleteRoute() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/transport/routes/${id}/`),
    onSuccess: after,
  });
}

export function useAddRider() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/transport/riders/", body, { schema: riderSchema }),
    onSuccess: after,
  });
}

export function useChangeRider() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.patch(`v1/transport/riders/${id}/`, body, { schema: riderSchema }),
    onSuccess: after,
  });
}

export function useEndRide() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/transport/riders/${id}/`, { schema: riderSchema }),
    onSuccess: after,
  });
}

export function useSaveRegister(id: string) {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: {
      trip: string;
      date: string;
      marks: { student: string; boarded: boolean }[];
      submit: boolean;
    }) => api.put(`v1/transport/routes/${id}/register/`, body, { schema: registerSchema }),
    onSuccess: after,
  });
}
