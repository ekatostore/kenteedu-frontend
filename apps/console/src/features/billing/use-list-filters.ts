"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useSearchBox } from "@/lib/use-search-box";

import type { ListFilters } from "./api";
import { listFiltersFrom, listSearch } from "./filters";

/** A billing list's filters, kept in the address, with a search box that follows them. */
export function useListFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = listFiltersFrom(new URLSearchParams(params.toString()));
  const update = (change: Partial<ListFilters>) => {
    const next = { ...filters, page: 1, ...change };
    router.replace(`${pathname}${listSearch(next)}`, { scroll: false });
  };
  const [q, setQ] = useSearchBox(filters.q, (value) => update({ q: value }));
  return { filters, update, q, setQ };
}
