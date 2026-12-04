/**
 * Finding a school for sign-in (getSchool, searchSchools). They use the API's public lookup
 * when NEXT_PUBLIC_API_MOCKS is "false", and the demo schools below otherwise.
 *
 * Signing in itself happens in the school app, on the school's own address
 * (<school>.<root>/sign-in), so this site only finds the school and sends the person there.
 *
 * Dev and preview only: add ?mock=error to the URL to try the "service unreachable" path.
 */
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

// Stand-ins for local development and tests (NEXT_PUBLIC_API_MOCKS).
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

/** GET /v1/schools/lookup/ → { results: [{ slug, name, town, region }] } */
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
  // The API keeps the same 16 regions as src/lib/ghana.ts.
  return body.results.map((school) => ({ ...school, region: school.region as Region }));
}

/** Find a school by its exact address (slug). Resolves null if there is none. */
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

/** Search schools by name or town. At most 8 results. */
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
