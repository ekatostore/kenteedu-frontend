import { z } from "zod";

import { apiMocksEnabled } from "@/config/env";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { delay, devMockMode } from "@/lib/dev-mock";
import type { Region } from "@/lib/ghana";

export interface School {
  slug: string;
  name: string;
  town: string;
  region: Region;
}

interface CallOptions {
  signal?: AbortSignal;
}

const DEMO_SCHOOLS: readonly School[] = [
  { slug: "northbridge", name: "Northbridge Academy", town: "East Legon", region: "Greater Accra" },
  { slug: "accragrace", name: "Accra Grace Academy", town: "Madina", region: "Greater Accra" },
  { slug: "temahills", name: "Tema Hills School", town: "Tema", region: "Greater Accra" },
  { slug: "kumasiroyal", name: "Kumasi Royal College", town: "Kumasi", region: "Ashanti" },
];

const SERVICE_UNAVAILABLE = new ApiError({
  status: 503,
  code: "service_unavailable",
  message: "We can’t reach the sign-in service right now. Check your connection and try again.",
});

function failIfServiceDown() {
  if (devMockMode() === "error") throw SERVICE_UNAVAILABLE;
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const lookupSchema = z.object({
  results: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      town: z.string(),
      region: z.string(),
    }),
  ),
});

function toSchools(body: z.infer<typeof lookupSchema>): School[] {
  return body.results.map((school) => ({ ...school, region: school.region as Region }));
}

export async function getSchool(
  slug: string,
  { signal }: CallOptions = {},
): Promise<School | null> {
  if (!apiMocksEnabled) {
    const body = await api.get(endpoints.schools.lookup, {
      query: { slug },
      schema: lookupSchema,
      signal,
    });
    return toSchools(body)[0] ?? null;
  }
  await delay(400, signal);
  failIfServiceDown();
  return DEMO_SCHOOLS.find((school) => school.slug === slug) ?? null;
}

export async function searchSchools(
  query: string,
  { signal }: CallOptions = {},
): Promise<School[]> {
  if (!apiMocksEnabled) {
    const body = await api.get(endpoints.schools.lookup, {
      query: { q: query },
      schema: lookupSchema,
      signal,
    });
    return toSchools(body);
  }
  await delay(600, signal);
  failIfServiceDown();
  const words = normalise(query).split(" ").filter(Boolean);
  return DEMO_SCHOOLS.filter((school) => {
    const haystack = normalise(`${school.name} ${school.town} ${school.slug}`);
    return words.every((word) => haystack.includes(word));
  }).slice(0, 8);
}
