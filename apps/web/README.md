# School platform — web app (`apps/web`)

The public marketing site for a multi-tenant school management platform for Ghanaian
schools (the school app itself is `apps/school`, on each school's own address). Built with Next.js (App Router), TypeScript and Tailwind CSS.
Deployed on Vercel. The Django API is built separately.

This app is one workspace of the frontend monorepo: see the root `README.md` for the layout,
the platform console (`apps/console`) and the shared packages. **Run the commands below from
the repository root**: they call this app's scripts.

> The product name and domain are **not final**. The name lives in one place —
> `packages/ui/src/lib/brand.ts` (read through `src/config/site.ts`) — and school addresses
> use `NEXT_PUBLIC_TENANT_ROOT_DOMAIN`.

## Requirements

- [Bun](https://bun.com) 1.2 or later — package manager and script runner (writes `bun.lock`)
- Node.js 24 LTS — Next.js, Vitest and Playwright run on Node (`nvm use` reads `.nvmrc`)

## Getting started

```bash
# 1. Install dependencies (creates bun.lock — commit it; CI installs with --frozen-lockfile)
bun install

# 2. Environment: the defaults work for local development
cp apps/web/.env.example apps/web/.env.local

# 3. Start the dev server
bun run dev          # http://localhost:3000
```

Pages to try: `/`, `/pricing`, `/request-to-join`, `/sign-in` (demo schools below),
`/contact`, `/about`, the legal pages, and `/specimen` (design system, development only).

To run the tests:

```bash
bun run check                          # lint, types, formatting, unit tests
bunx playwright install chromium       # once: the browser for end-to-end tests
bun run test:e2e                       # starts the dev server itself
```

To try a production build locally:

```bash
bun run build:web && bun run --filter @repo/web start   # http://localhost:3000
```

Dependency versions are pinned by major version in `package.json`. Two are held back on
purpose: **TypeScript 6** (TypeScript 7 has no JavaScript API yet, which `next build` and
typescript-eslint use) and **ESLint 9** (some React lint plugins don't support ESLint 10 yet).

> **Use `bun run test`, not `bun test`.** `bun test` starts Bun's own test runner, which
> doesn't read `vitest.config.mts`. All test scripts must go through `bun run`.

Bun only runs install scripts for packages on its built-in trusted list (which includes
`esbuild` and `sharp`). If `bun install` reports blocked scripts, check them with
`bun pm untrusted` and allow one with `bun pm trust <package>`.

## Environment variables

All variables are validated in `src/config/env.ts`; a missing or malformed value fails the build.

| Variable                           | Purpose                                               | Local default                         |
| ---------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`             | Canonical URL for metadata, sitemap and OG images     | `http://localhost:3000`               |
| `NEXT_PUBLIC_API_URL`              | Base URL of the Django API                            | `http://localhost:8000/api`           |
| `NEXT_PUBLIC_TENANT_ROOT_DOMAIN`   | Root domain for school addresses `{school}.{root}`    | `localhost:3000`                      |
| `NEXT_PUBLIC_APP_ENV` (optional)   | Force the environment (`test` in CI e2e runs)         | from Vercel / `NODE_ENV`              |
| `NEXT_PUBLIC_API_MOCKS` (optional) | `false` sends forms to the API; `true` uses stand-ins | `true` (always `false` in production) |

Local defaults only apply to `bun run dev` and tests. Production builds (including
`bun run build` on your machine) need real values — copy `apps/web/.env.example` to
`apps/web/.env.local`.
On Vercel, `NEXT_PUBLIC_SITE_URL` falls back to the deployment URL when unset, so preview
deployments get correct canonical and Open Graph URLs.

## Scripts

| Script                | What it does                                     |
| --------------------- | ------------------------------------------------ |
| `bun run dev`         | Start the dev server (Turbopack)                 |
| `bun run build`       | Production build                                 |
| `bun run start`       | Serve the production build                       |
| `bun run lint`        | ESLint (Next.js, TypeScript, strict jsx-a11y)    |
| `bun run typecheck`   | TypeScript, no emit                              |
| `bun run format`      | Prettier with Tailwind class sorting             |
| `bun run test`        | Vitest unit and component tests                  |
| `bun run test:e2e`    | Playwright end-to-end tests (see Testing)        |
| `bun run test:e2e:ui` | Playwright's UI mode, for debugging a test       |
| `bun run lighthouse`  | Lighthouse CI against a production build         |
| `bun run check`       | Lint, types, formatting and unit tests in one go |

A pre-commit hook (Husky + lint-staged) lints and formats staged files and type-checks the project.

## Design system

- **Tokens** — `packages/ui/src/styles/tokens.css` (`@theme`): colour, type scale, radii,
  shadows, motion. Element defaults and brand utilities are in `packages/ui/src/styles/base.css`;
  this app's `src/styles/globals.css` imports both and adds the scroll-reveal styles.
  Tailwind's default palette and type sizes are cleared, so only these tokens exist.
- **Fonts** — `src/app/fonts.ts`: **Bricolage Grotesque** for page titles, headings and display
  figures; **Plus Jakarta Sans** for everything else (reading text, navigation, buttons, forms,
  labels, numbers). The OG images still use the Inter files described below.
  Noto Sans is a character fallback only, for Ghanaian-language letters (ɛ ɔ ŋ ɖ ƒ ʋ ɣ) or
  the cedi sign if a font lacks them; it downloads only when such a character appears.
- **Primitives** — `packages/ui/src/components`, imported as `@repo/ui/<name>` (for example
  `@repo/ui/button`, `@repo/ui/kente-stripe`) and shared with the console. This app's own brand
  pieces (logo, product preview) are in `src/components/brand`.
- **Motion** — rules in `src/config/motion.ts`: transform and opacity only, nothing over 0.5s,
  and the user's reduced-motion setting always wins.
  - `components/motion/reveal.tsx` — fade-up on scroll. Content is never hidden in the server
    HTML; only sections still below the fold are hidden after load, so no-JS visitors,
    printing and find-in-page all see everything.
  - `parallax.tsx` (hero preview), `scroll-progress-line.tsx` (a scroll-filled line, not used
    at the moment) and
    `page-transition.tsx` (via `app/(marketing)/template.tsx`; the first load never animates)
    use Motion, loaded once through `motion-provider.tsx`.
  - The Kente weave is pure CSS on a scroll timeline (`globals.css`); browsers without
    scroll timelines show a still stripe.
- **Specimen** — run `bun run dev` and open `/specimen` to see every token and component.
  The page returns 404 in production and is never indexed.

## Project structure

Folders fill in over the build stages; this is the target layout.

```
src/
  app/
    (marketing)/   Public marketing pages — header + footer layout
    (auth)/        School sign-in — minimal split-screen layout
    (app)/         Not used: the school app is apps/school (see its README)
    (dev)/         Development-only pages (design-system specimen)
  components/
    layout/        Header, mobile nav, footer, skip link
    brand/         Logo, product preview (the Kente stripe is in packages/ui)
    motion/        Motion provider, reveal, stagger, parallax
  features/        Feature modules: marketing sections, join-request, auth
  lib/             API client and query client (built on packages/api), SEO helpers, formatting
  hooks/           Shared React hooks
  config/          env, site and motion configuration
  styles/          Tailwind entry point (tokens and base styles come from packages/ui)
e2e/               Playwright tests
```

## Conventions

- **Server Components by default.** Add `"use client"` only for interactivity, and keep client
  components small (islands).
- **Use tokens, never raw values.** No hex colours or ad-hoc font sizes in components.
- **Imports** use the `@/` alias for `src/`.
- **Marked placeholders** — search for these before launch:
  - `TODO(backend)` — waiting on the Django API
  - `TODO(brand)` — product name and domain not final
  - `TODO(copy)` — copy or numbers to confirm
  - `TODO(legal)` — text to be supplied by a lawyer

## The API and its stand-ins

The **join** and **contact** forms and the sign-in page's **school finder** are connected
to the Django API (the `school-platform-api` project). Signing in itself happens on each
school's own address (`<slug>.<root>/sign-in`), where the API's `/api/v1/auth/` endpoints
answer. That page belongs to the school app (`apps/school`): once a school is found, this
site remembers it on the device and links to `<slug>.<root>/sign-in`. Locally the school app
runs on port 3002, so `NEXT_PUBLIC_TENANT_ROOT_DOMAIN` defaults to `localhost:3002`.

Outside production the forms and the school finder use built-in stand-ins by default, so the site and its tests
work without the API running. To send them to a local API, put this in `.env.local` and
restart `bun run dev`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_API_MOCKS=false
```

Production always uses the real API. With the stand-ins on, you can force the failure
paths by adding `?mock=` to the page URL:

| Page               | `?mock=`                                                       |
| ------------------ | -------------------------------------------------------------- |
| `/request-to-join` | `error` (service down), `field-error` (server rejects a field) |
| `/sign-in`         | `error` (service down)                                         |
| `/contact`         | `error` (service down), `field-error` (server rejects a field) |

Demo schools for sign-in: `northbridge`, `accragrace`, `temahills`, `kumasiroyal`
(e.g. `/sign-in?school=northbridge`).

## Testing

| Layer              | Where                                           | What it covers                                                               |
| ------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------- |
| Unit and component | `src/**/*.test.ts(x)` (Vitest, Testing Library) | Validation, helpers, forms, sign-in flow, structured data                    |
| End to end         | `e2e/*.spec.ts` (Playwright)                    | Pages, forms, sign-in, SEO files, motion                                     |
| Accessibility      | `e2e/a11y.spec.ts` (axe)                        | WCAG 2.2 AA on every page and on error, menu and sign-in states              |
| Keyboard           | `e2e/keyboard.spec.ts`                          | Focus rings, menu focus trap, FAQ, slider, sign-in and forms without a mouse |
| Layout             | `e2e/responsive.spec.ts`                        | 320px reflow on every page, 200% text, 44px touch targets                    |
| Performance        | `lighthouserc.json` (CI only)                   | Lighthouse 90+ (accessibility 95+) on the main pages                         |

Playwright runs three projects: **desktop**, **mobile** (Pixel 7) and **reduced-motion**
(the suite again with "reduce motion" on). Run one with `bun run test:e2e --project=mobile`.
The page list for these specs is `e2e/support/routes.ts` — add new pages there.

Tests that type or click use `gotoReady()` (`e2e/support/navigation.ts`), which waits for
React to hydrate; outside production the app marks this with `<html data-hydrated>`.

To run Lighthouse locally, build as production first (real values in `.env.local`):

```bash
bun run build:web && bun run --filter @repo/web lighthouse   # reports in apps/web/.lighthouseci/
```

## Downloads (sample report card and import template)

The home page offers two files from `public/downloads/`, built by a Python script:

```bash
python3 -m pip install reportlab openpyxl
python3 scripts/downloads/generate_downloads.py --brand "KenteEdu" --fonts path/to/inter-ttf
```

- `sample-report-card.pdf` — a GES-style terminal report for a made-up pupil, plus a preview
  image (needs `pdftoppm` from Poppler). The grading scale is in the script: `TODO(confirm)`.
- `student-import-template.xlsx` — Read me, Students (with drop-down lists) and Example sheets.

`--fonts` points to a folder of Inter TrueType files (`Inter-Regular.ttf`, `-SemiBold`, `-Bold`,
`-ExtraBold`); without it the PDF uses Helvetica. Rerun when the product name changes, then
copy the byte sizes the script prints into `src/config/downloads.ts` — a unit test checks them.

## SEO and sharing

- **Metadata** — every page uses `buildMetadata()` (`src/lib/seo.ts`): title, description,
  canonical URL and Open Graph tags. Preview and local builds are always `noindex`.
- **Sitemap and robots** — `src/app/sitemap.ts` lists the pages in `src/lib/sitemap.ts`;
  add new public pages there. `robots.txt` blocks everything outside production.
- **Share images and icons** — generated at build time from `src/lib/og/` (brand colours,
  Kente stripe, placeholder logo). Pages with their own card have an `opengraph-image.tsx`
  next to `page.tsx`. To use the brand fonts in them, see `src/assets/fonts/README.md`.
- **Structured data** — schema.org JSON-LD from `src/lib/structured-data/` on the home,
  pricing, about and contact pages. Placeholder contact details are left out automatically.
- **Legal pages** — content lives in `src/features/legal/content/`. While a document's
  `status` is `"draft"` it shows a banner, is `noindex` and stays out of the sitemap.

## Deployment (Vercel)

1. Import the repository in Vercel and set **Root Directory** to `apps/web`. Vercel finds the
   workspace root, installs with Bun from `bun.lock`, and builds this app; keep the framework
   preset (Next.js) and the default build command.
2. Set the environment variables above for **Production** and **Preview**.
3. Node.js version: 24.x (Project Settings → Build and Deployment).
