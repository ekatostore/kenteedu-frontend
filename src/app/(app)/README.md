# (app) route group — reserved

The school app (dashboards, people, academics, settings…) will live here,
served on each school's own address: `{school}.{NEXT_PUBLIC_TENANT_ROOT_DOMAIN}`.

When the first app route is added:

- Create `layout.tsx` here and wrap children in `QueryProvider` from `@/lib/query/provider`.
  Keep it out of the root layout so marketing pages don't ship TanStack Query.
- Data fetching goes through `@/lib/api` (typed client, `ApiError`, `endpoints`).
- Shared building blocks come from `@/components/ui`; app-only features go in `@/features/*`.
