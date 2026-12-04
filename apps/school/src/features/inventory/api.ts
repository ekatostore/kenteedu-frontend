"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Inventory: backend apps/inventory/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });
const person = z.object({ id: z.string(), full_name: z.string() });

export const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: text,
  unit: text,
  code: text,
  location: text,
  reorder_level: z.number(),
  quantity: z.number(),
  low: z.boolean(),
  price: z.string().nullable(),
  notes: text,
  active: z.boolean(),
});

export type Item = z.infer<typeof itemSchema>;

export const movementSchema = z.object({
  id: z.string(),
  item: ref,
  unit: text,
  kind: z.string(),
  kind_label: text,
  quantity: z.number(),
  balance: z.number(),
  date: z.string(),
  student: ref.nullable(),
  staff: person.nullable(),
  other: text,
  supplier: text,
  unit_cost: z.string().nullable(),
  reference: text,
  note: text,
  charge: z.string().nullable(),
  charged_on_invoice: text,
  by: text,
});

export type Movement = z.infer<typeof movementSchema>;

const itemDetailSchema = itemSchema.extend({ movements: z.array(movementSchema).optional() });

export type ItemDetail = z.infer<typeof itemDetailSchema>;

export const requestSchema = z.object({
  id: z.string(),
  requested_by: text,
  purpose: text,
  needed_by: z.string().nullable(),
  status: z.enum(["waiting", "issued", "declined", "cancelled"]),
  status_label: text,
  created_at: z.string(),
  decided_by: text,
  decided_at: z.string().nullable(),
  decision_note: text,
  lines: z.array(
    z.object({
      id: z.number(),
      item: ref,
      unit: text,
      in_stock: z.number(),
      quantity: z.number(),
      issued: z.number(),
    }),
  ),
});

export type StockRequest = z.infer<typeof requestSchema>;

export const assetSchema = z.object({
  id: z.string(),
  tag: z.string(),
  name: z.string(),
  category: text,
  serial_number: text,
  location: text,
  custodian: person.nullable(),
  condition: z.string(),
  condition_label: text,
  status: z.string(),
  status_label: text,
  purchased_on: z.string().nullable(),
  cost: z.string().nullable(),
  supplier: text,
  warranty_until: z.string().nullable(),
  notes: text,
  history: z.array(z.object({ text: z.string(), at: z.string(), by: text })).optional(),
});

export type Asset = z.infer<typeof assetSchema>;

const overviewSchema = z.object({
  manages: z.boolean(),
  can_request: z.boolean(),
  summary: z
    .object({
      items: z.number(),
      low: z.number(),
      waiting: z.number(),
      assets: z.number(),
      attention: z.number(),
    })
    .nullable(),
  categories: z.array(z.string()),
  staff: z.array(person),
  next_tag: text,
});

export type InventoryOverview = z.infer<typeof overviewSchema>;

type Query = Record<string, string | undefined>;

export const inventoryKeys = {
  all: ["school", "inventory"] as const,
  overview: ["school", "inventory", "overview"] as const,
  items: (query: Query) => ["school", "inventory", "items", query] as const,
  item: (id: string) => ["school", "inventory", "item", id] as const,
  movements: (query: Query) => ["school", "inventory", "movements", query] as const,
  requests: (query: Query) => ["school", "inventory", "requests", query] as const,
  assets: (query: Query) => ["school", "inventory", "assets", query] as const,
  asset: (id: string) => ["school", "inventory", "asset", id] as const,
};

export function useInventory() {
  return useQuery({
    queryKey: inventoryKeys.overview,
    queryFn: ({ signal }) => api.get("v1/inventory/", { schema: overviewSchema, signal }),
  });
}

export function useItems(query: Query, enabled = true) {
  return useQuery({
    queryKey: inventoryKeys.items(query),
    queryFn: ({ signal }) =>
      api.get("v1/inventory/items/", { query, schema: paginated(itemSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useItem(id: string) {
  return useQuery({
    queryKey: inventoryKeys.item(id),
    queryFn: ({ signal }) =>
      api.get(`v1/inventory/items/${id}/`, { schema: itemDetailSchema, signal }),
    retry: false,
  });
}

export function useMovements(query: Query, enabled = true) {
  return useQuery({
    queryKey: inventoryKeys.movements(query),
    queryFn: ({ signal }) =>
      api.get("v1/inventory/movements/", { query, schema: paginated(movementSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRequests(query: Query, enabled = true) {
  return useQuery({
    queryKey: inventoryKeys.requests(query),
    queryFn: ({ signal }) =>
      api.get("v1/inventory/requests/", { query, schema: paginated(requestSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAssets(query: Query, enabled = true) {
  return useQuery({
    queryKey: inventoryKeys.assets(query),
    queryFn: ({ signal }) =>
      api.get("v1/inventory/assets/", { query, schema: paginated(assetSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAsset(id: string) {
  return useQuery({
    queryKey: inventoryKeys.asset(id),
    queryFn: ({ signal }) => api.get(`v1/inventory/assets/${id}/`, { schema: assetSchema, signal }),
    retry: false,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: inventoryKeys.all });
}

export function useSaveItem() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/inventory/items/${id}/`, body, { schema: itemSchema })
        : api.post("v1/inventory/items/", body, { schema: itemSchema }),
    onSuccess: after,
  });
}

export function useDeleteItem() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/inventory/items/${id}/`),
    onSuccess: after,
  });
}

export function useMove(id: string) {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ kind, body }: { kind: string; body: Record<string, unknown> }) =>
      api.post(`v1/inventory/items/${id}/${kind}/`, body, { schema: movementSchema }),
    onSuccess: after,
  });
}

export function useChargeNow() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/inventory/movements/${id}/charge/`, undefined, { schema: movementSchema }),
    onSuccess: after,
  });
}

export function useAskStore() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/inventory/requests/", body, { schema: requestSchema }),
    onSuccess: after,
  });
}

export function useRequestAction() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: "issue" | "decline" | "cancel";
      body?: Record<string, unknown>;
    }) => api.post(`v1/inventory/requests/${id}/${action}/`, body, { schema: requestSchema }),
    onSuccess: after,
  });
}

export function useSaveAsset() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/inventory/assets/${id}/`, body, { schema: assetSchema })
        : api.post("v1/inventory/assets/", body, { schema: assetSchema }),
    onSuccess: after,
  });
}

export function useDeleteAsset() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/inventory/assets/${id}/`),
    onSuccess: after,
  });
}
