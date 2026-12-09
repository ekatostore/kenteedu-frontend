# KenteEdu frontend

KenteEdu is a school management platform built for schools in Ghana. A school signs up and gets its own address (`yourschool.kenteedu.com`). Everyone there signs in at that address: the head teacher, teachers, the bursar, parents and students. Each of them sees what their role allows: registers and gradebooks for teachers, fees and report cards for parents, the whole school for the head.

This repository holds the three web apps people actually use, plus the code they share. The backend (a Django API) is in the [backend repository](https://github.com/ekatostore/kenteedu-backend), and you'll need it running for the school app and the console to work.

## The three apps

| App                | What it is                                                                                                                                                                                                                                                                                             | Local address                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| **`apps/web`**     | The public website: features, pricing, the "Request to join" form, and a sign-in page that finds your school and sends you there.                                                                                                                                                                      | http://localhost:3000              |
| **`apps/console`** | The platform console, for the KenteEdu team: join requests and demos, setting up new schools, billing, backups, support sign-in and SMS sender IDs.                                                                                                                                                    | http://localhost:3001              |
| **`apps/school`**  | The app each school runs on its own address: dashboards, students and staff, timetable, attendance, exams and report cards, fees, announcements, chat, settings and the optional modules (library, transport, hostel and more). It installs on a phone and keeps registers and scores working offline. | http://akwaaba-demo.localhost:3002 |

Two shared packages sit underneath:

- **`packages/ui`**: the design kit (colours, type, Kente details, buttons, dialogs, forms) and the self-hosted fonts.
- **`packages/api`**: the API client, error handling and data-fetching setup.

The apps never import from each other. Anything shared lives in a package.

**Stack:** Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS 4, TanStack Query, zod, Vitest and Playwright. The monorepo is managed with Bun workspaces.

## Running it on your computer

You'll need:

- **[Bun](https://bun.com)** 1.2 or newer, to install packages and run scripts.
- **Node.js 24** (the version in `.nvmrc`). Next.js and the tests run on it.
- **The backend running** on port 8000 for the console and the school app. Its README walks you through it, including a demo school to play with. The public website works without it.

Everything works the same on Windows, macOS and Linux.

### 1. Get the code and install

```bash
git clone https://github.com/ekatostore/kenteedu-frontend.git frontend
cd frontend
bun install
```

One `bun install` at the root installs every app and package.

### 2. Settings (optional)

Each app has a `.env.example`. The defaults already work on your own computer, so you only need a `.env.local` if you want to change something. To make one, copy it next to the example:

```powershell
copy apps\school\.env.example apps\school\.env.local
```

(`cp apps/school/.env.example apps/school/.env.local` on macOS or Linux.)

One setting you may want: the public website sends its forms to built-in stand-ins by default, so it works without the backend. To send them to your local API instead, set `NEXT_PUBLIC_API_MOCKS=false` in `apps/web/.env.local`.

### 3. Start an app

Start each app in its own terminal:

```bash
bun run dev:web        # public website  → http://localhost:3000
bun run dev:console    # console         → http://localhost:3001
bun run dev:school     # school app      → http://<school>.localhost:3002
```

Then:

- **The console**: open http://localhost:3001 and sign in with the account you made with `create_platform_admin` in the backend, plus the 6-digit code from your authenticator app.
- **A school**: with the backend's demo school in place (`python manage.py seed_demo`), open **http://akwaaba-demo.localhost:3002**. Sign in as the head teacher, `akua.quaye@example.com`, or as a parent, `aba.amoah@example.com`. The password for both is `Akwaaba#Demo2026`. Try signing in as both, in two browser windows, to see the chat and notifications working live.

Each school runs at its own `<school>.localhost` address, just as it will at `<school>.kenteedu.com`. Chrome, Edge and Firefox send any `*.localhost` address to your own computer, so there's nothing to set up.

## Scripts

Run these from the repository root.

| Command                                          | What it does                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------- |
| `bun run dev:web` / `dev:console` / `dev:school` | Start one app in development mode                                         |
| `bun run build`                                  | Production build of all three apps                                        |
| `bun run lint`                                   | ESLint over the whole repository                                          |
| `bun run typecheck`                              | TypeScript in every app and package                                       |
| `bun run format`                                 | Prettier, including Tailwind class ordering                               |
| `bun run test`                                   | Unit tests (Vitest) everywhere                                            |
| `bun run test:e2e`                               | Browser tests (Playwright) for the public website                         |
| `bun run check`                                  | Lint, types, formatting and unit tests in one go. Run it before you push. |

Use `bun run test`, not `bun test`: `bun test` is Bun's own test runner, which doesn't read the Vitest setup.

To run one app's tests on their own: `bun run --filter @repo/school test`.

**Git hooks:** committing runs ESLint and Prettier on the files you've staged, and pushing runs the type checker. They're installed by `bun install`.

**Code style:** the code carries no comments, by choice. Explanations live in the docs (below), so keep new code that way too.

## Where things are

```
apps/
  web/        public website
  console/    platform console
  school/     the school app
    src/app/          routes (pages and layouts)
    src/features/     one folder per area: attendance, fees, messages, settings…
    src/lib/          small helpers shared by the app
    public/sw.js      the service worker (installable app, offline, phone notifications)
packages/
  ui/         design kit, styles and fonts (@repo/ui/<component>)
  api/        API client and data fetching (@repo/api)
docs/         reference notes
```

The console and the school app never call the API directly from the browser. They call `/api/…` on their own address, and Next.js forwards it to the backend. That keeps sign-in cookies tied to the app (and to each school) and avoids cross-site requests.

## Troubleshooting

- **The page shows a school error, or sign-in fails straight away**: check that the backend is running on port 8000, and that the school exists (`python manage.py seed_demo` for the demo).
- **"Port 3002 is already in use"**: a previous dev server is still running. On Windows, Ctrl+C doesn't always stop it when it was started with `bun run dev:school`. Close that terminal, or free the port:

  ```powershell
  Get-NetTCPConnection -LocalPort 3002 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
  ```

  Running the app from its own folder (`cd apps/school`, then `bun run dev`) lets Ctrl+C stop it normally.

- **The app runs old code after an update** (errors like "… is not a function"): stop the dev server, delete the app's `.next` folder and start again. If you've turned on the service worker in development (`NEXT_PUBLIC_ENABLE_SW=true`), also clear the site's data in the browser (DevTools → Application → Storage → Clear site data).
- **Something odd after pulling changes**: run `bun install` again. Someone may have added a package.

## Going live

Each app is its own Vercel project from this one repository (Root Directory `apps/web`, `apps/console` or `apps/school`). The school app takes the wildcard domain (`*.kenteedu.com`). [docs/details.md](docs/details.md) covers the environment variables, error monitoring, the installable school app and the security notes. The full go-live order, including the backend and DNS, is in the backend's `docs/deploy-checklist.md`.
