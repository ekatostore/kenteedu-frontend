# School platform — frontends

One repository, two Next.js apps and the packages they share. The Django API is in its own
repository (`school-platform-api`).

```
apps/
  web/        Marketing site (now) and the school app (next). Port 3000.
  console/    Platform console for the team, at console.<domain>. Port 3001.
packages/
  ui/         Design kit: tokens, base styles and components (@repo/ui/<name>)
  api/        API client, errors, list envelope and the TanStack Query client (@repo/api)
```

The apps never import each other. Anything both need goes in a package, and the lint rules
stop a package from importing app code.

## Requirements

- [Bun](https://bun.com) 1.2 or later: installs packages for every workspace and runs scripts
- Node.js 24 LTS: Next.js, Vitest and Playwright run on Node (`nvm use` reads `.nvmrc`)

Everything works the same on Windows, macOS and Linux.

## Getting started

Run these from the repository root.

```bash
bun install                  # every workspace at once; writes bun.lock (commit it)

bun run dev                  # the web app       → http://localhost:3000
bun run dev:console          # the console       → http://localhost:3001
```

Environment files are per app and optional locally (the defaults work):
`apps/web/.env.example` and `apps/console/.env.example` → copy to `.env.local` next to them.

The console needs the Django API running (`python manage.py runserver` → port 8000). It
forwards `/api/*` there, so sign in with a console account you created with the API's
`create_platform_admin` command (see the API's README).

## Scripts (from the root)

| Script                | What it does                                                 |
| --------------------- | ------------------------------------------------------------ |
| `bun run dev`         | Web app dev server (same as `dev:web`)                       |
| `bun run dev:console` | Console dev server                                           |
| `bun run build`       | Production build of both apps (`build:web`, `build:console`) |
| `bun run lint`        | ESLint over the whole repository (one config, at the root)   |
| `bun run typecheck`   | TypeScript in every workspace                                |
| `bun run format`      | Prettier with Tailwind class sorting, everywhere             |
| `bun run test`        | Vitest in every workspace                                    |
| `bun run test:e2e`    | Playwright end-to-end tests for the web app                  |
| `bun run check`       | Lint, types, formatting and unit tests in one go             |

To run one workspace's script: `bun run --filter @repo/console test`.

> Use `bun run test`, not `bun test`: `bun test` is Bun's own test runner and doesn't read the
> Vitest configs.

## Shared packages

- **`@repo/ui`** — import each component by name: `import { Button } from "@repo/ui/button"`.
  Also `@repo/ui/cn` (class names), `@repo/ui/brand` (the product name, not final yet) and the
  styles. Each app's `globals.css` starts with:

  ```css
  @import "tailwindcss";
  @import "@repo/ui/styles/tokens.css";
  @import "@repo/ui/styles/base.css";
  @source "../../../../packages/ui/src"; /* so Tailwind makes the classes the kit uses */
  ```

  New primitives go in `packages/ui/src/components/` (one file each, with a test where there's
  behaviour). They must work in both apps.

- **`@repo/api`** — `createApiClient({ baseUrl })` gives an app its `api.get/post/…`, with
  timeouts, the CSRF header, typed `ApiError`s and optional zod checks of every response.
  `paginated(schema)` reads the API's `{count, page, page_size, total_pages, results}`.
  `@repo/api/query` makes the TanStack Query client (and tells an app when a session ends).

The packages ship TypeScript source; each app lists them in `transpilePackages`.

## Deploying (Vercel)

Three Vercel projects from this one repository (the full go-live order, with DNS and the
API, is in the API's `docs/deploy-checklist.md`):

| Project | Root Directory | Domain                             | Environment variables                                                  |
| ------- | -------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| Web     | `apps/web`     | `kenteedu.com`, `www.kenteedu.com` | see `apps/web/README.md`                                               |
| Console | `apps/console` | `console.kenteedu.com`             | `API_ORIGIN`, `NEXT_PUBLIC_TENANT_ROOT_DOMAIN`                         |
| School  | `apps/school`  | `*.kenteedu.com`                   | `API_ORIGIN`, `NEXT_PUBLIC_TENANT_ROOT_DOMAIN`, `NEXT_PUBLIC_SITE_URL` |

Vercel finds the workspace root, installs with Bun from `bun.lock`, and builds the app in the
Root Directory. Set Node.js to 24.x in each project.

On the API (Render), when traffic arrives through Vercel's `/api` forwarding there are two
proxies in front of Django (Vercel, then Render): set `TRUSTED_PROXY_COUNT=2` so rate limits
and the audit log see the visitor's real IP address. Add the console's address to the API's
`CONSOLE_URL`.

### Error monitoring (Sentry)

Each app loads Sentry in `src/instrumentation.ts` (server and edge) and
`src/instrumentation-client.ts` (browser), with the shared settings from
`@repo/api/monitoring`. It stays off until `NEXT_PUBLIC_SENTRY_DSN` is set. Errors are tagged
with the app (`web`, `console`, `school`); no IP addresses, cookies or request bodies are
sent, and tokens are cut out of addresses. The Sentry ingest address is added to each app's
Content Security Policy automatically.

Set `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` on Vercel to upload source maps at
build time; without them the build still works.

### The installable school app (P1)

`apps/school` is a PWA: `src/app/manifest.ts` (named after the school, from the API),
`src/app/pwa-icon/[size]` (the school's letter on its colour) and `public/sw.js`, registered
by `features/pwa/service-worker.tsx` as `/sw.js?v=<commit>`.

- The service worker keeps the built code and the pages that open offline (registers,
  gradebook, `/changes`, dashboard); any other page offline shows `/offline`. It never caches
  `/api`. It also shows phone notifications (Web Push) and opens their page when tapped.
- `features/offline`: what the API sent is kept per person in IndexedDB
  (`offlineFirst`), saves made offline wait in an outbox and are sent by `useSync()` in the
  shell; conflicts are chosen on `/changes`. Sign-out (and 7 days unused) deletes it all.
- It runs in production builds. To try it with `bun run dev`, set `NEXT_PUBLIC_ENABLE_SW=true`
  in `apps/school/.env.local` (then reload twice after code changes, or untick it in the
  browser's Application tab). Chrome DevTools → Application → Service workers → Offline
  lets you test without unplugging.

### Security notes (review of 3 Dec 2026)

- The API client (`@repo/api`) sends cookies to this site's own origin only
  (`credentials: "same-origin"`). The console and school apps call `/api` on their own
  address; the website's cross-origin forms carry no cookies.
- Addresses that arrive in data are followed only when expected: checkout redirects go to
  Paystack over https or stay in the app (`apps/school/src/lib/safe-url.ts`); a file is opened
  in a tab only when it's a PDF; newsletter report links are links only when they're http(s);
  the service worker opens in-app paths only.
- Still to do before launch: `script-src` allows inline scripts in all three apps. Tightening it
  needs a per-request nonce (which makes every page dynamic) and a real build to test.

## Continuous integration

`.github/workflows/ci.yml` runs lint, types, formatting and unit tests for every workspace,
builds both apps, runs the web app's end-to-end tests, and scores the web app with Lighthouse.
