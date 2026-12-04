# Platform console (`apps/console`)

The KenteEdu team's console at `console.<domain>`: onboarding, schools and their databases,
billing, the team, the audit log and settings. Staff only; never indexed. It follows the
designs in "02 Platform console (developers)".

Run everything from the repository root (see the root `README.md`):

```bash
bun run dev:console     # http://localhost:3001 (the Django API must be on port 8000)
bun run --filter @repo/console test
```

## How it talks to the API

The browser only ever calls `/api/*` on the console's own address; `next.config.ts` forwards
it to `API_ORIGIN` (the Django API). So:

- the session and CSRF cookies are first-party, and no CORS is needed;
- every POST carries the `csrftoken` cookie as `X-CSRFToken` (done by `@repo/api`);
- Django's URLs keep their trailing slash (`skipTrailingSlashRedirect` plus two rewrites).

`src/lib/api.ts` is the console's client. Responses are checked with zod schemas next to the
feature that uses them (`features/*/api.ts`).

## Signing in

- **Sign in (01)** — work email, password and authenticator code in one request.
  Wrong details always get the same answer; the password and code are cleared, the email kept.
- **Setup links** — invitations and 2-step resets arrive as `/setup?token=…`. The page reads
  the token once, removes it from the address bar, shows the authenticator QR code (made in
  the browser) and its key, then finishes and signs in. The token only travels in POST bodies.
- **Sessions** — every page under `(console)` checks `GET /v1/console/auth/me/` first. When any
  request finds the session over (8 hours, or ended elsewhere), the browser goes to
  `/sign-in?next=…&ended=1` and comes back afterwards. `next` only accepts paths on this site.
- **Permissions** — the API's permission strings (`billing.manage`…) come with `/me`.
  `useSession().can("…")` hides what a role can't use; the API enforces it regardless.

## Layout

```
src/
  app/
    (auth)/        sign-in, setup — white card on the dark page
    (console)/     everything after sign-in, inside the shell (sidebar + top bar)
  config/          env (validated), navigation (sidebar, by permission)
  features/
    auth/          API calls, schemas, session, sign-in and setup forms
    shell/         sidebar, top bar, user menu, badges, the signed-in gate
    overview/      screen 02
  components/      console-only pieces
  lib/             API client, providers, formatting, form helpers
```

## Environment variables

| Variable                             | Purpose                                                              | Local default                 |
| ------------------------------------ | -------------------------------------------------------------------- | ----------------------------- |
| `API_ORIGIN` (server only)           | The Django API, e.g. `https://api.kenteedu.com`. Required on Vercel. | `http://localhost:8000`       |
| `NEXT_PUBLIC_TENANT_ROOT_DOMAIN`     | Schools live at `<subdomain>.<this>`                                 | `localhost:3000`              |
| `NEXT_PUBLIC_APP_VERSION` (optional) | Shown in the sidebar footer                                          | the Vercel commit, or `local` |
| `NEXT_PUBLIC_APP_ENV` (optional)     | Force the environment badge                                          | from Vercel / `NODE_ENV`      |

## Build stages

- **F1a:** monorepo, sign-in, setup links, the shell, the overview (01, 02).
- **F1b:** onboarding requests with filters, search, export and row actions (11); a request
  with its owner, stage, notes, activity, decline and reopen (12); notifications with each
  person's channels and who hears about new requests (13); booking and cancelling demos (16).
- **F1c:** schools with search and plan/status/region filters (03); creating a school, from
  scratch or from a join request, or saving it as a draft (04); setup progress with its live log
  and Retry (05); a school's page with its subscription, database (back up now, run migration),
  modules, details, admins and latest invoices, plus suspend and reactivate (06, 15); tenant
  databases with the latest rollout, Retry failed, clusters, Backup all and Roll out migration
  (09).
- **F1d:** plans & pricing with the plan cards, new plans, the after-grace policy,
  the text on every invoice and add-ons (07); subscriptions & invoices as four tabs (invoices
  with the four figures, filters, export and Send reminders; subscriptions with Change plan;
  payments with proof downloads and Reverse; the renewal calendar by month) (08); an invoice with
  its lines, history and payments, Send reminder, Download PDF, Void and Record a payment with
  proof (14). Create invoice (next period or other charges) from the invoices list or a school's
  page; Change plan from a school's page too.
- **F1e:** team & access with invitations (invite, resend, revoke) and each
  member's menu (change role, reset 2-step, unlock, deactivate, reactivate) (10); the platform
  audit log with search, who, action and date filters, paging and CSV export (17); platform
  settings in five tabs, with one Save bar for all of them (18).
- **F1f (this stage):** backups & restores (Phase 11): the backup status (storage, last night,
  last drill), every backup with kind/status filters, restores and drills, and one restore's
  page with its live log and Undo; Restore from a backup (Super Admin, typing the subdomain,
  with a safety backup first); a school's latest backups on its page; Archive, Unarchive and
  Delete for good on a school's page.
- **Next:** the school app (F2–F6).

Not built because the API has nothing behind them yet: "Sign in as support", "Reset admin
password" and the Usage card (storage, SMS credits, staff accounts) on 02/06, "Extend trial /
grace" on 02/06, and CPU/disk figures for clusters on 02/09. The school page shows its sections
on one page rather than in tabs.

On 02/18 the SMS and email providers, sender ID, base domain, reserved subdomains, backup
storage and Paystack are set in the API's environment on Render, so the page shows them without
letting them be changed. The support sign-in rule, "2-step for school admins" and the custom
domain switch are saved and audited, but nothing in the API acts on them yet.

Backups can't be downloaded from the console (by design: only through the bucket's own access
controls), and the platform database is restored with the `restore_backup` command, not from
here. Restoring, undoing, archiving, unarchiving and purging are for Platform Super Admins; the
buttons only show for them.

### Pages built so far

| Page                                      | Address                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| Requests list (02/11)                     | `/onboarding?stage=new&owner=me&q=…&page=2` (filters live in the address)       |
| One request (02/12, 02/16)                | `/onboarding/requests/<id>` (the link in notification emails)                   |
| Notifications (02/13)                     | `/notifications`                                                                |
| Schools (02/03)                           | `/schools?q=…&plan=term&status=trial&region=Volta`                              |
| Create a school (02/04)                   | `/schools/new`, or `/schools/new?request=<id>` from a join request              |
| Setup progress (02/05)                    | `/schools/<id>/provisioning` (checked every 2 seconds until it ends)            |
| A school (02/06, 02/15)                   | `/schools/<id>`                                                                 |
| Tenant databases (02/09)                  | `/databases`                                                                    |
| Plans & pricing (02/07)                   | `/billing/pricing`                                                              |
| Invoices (02/08)                          | `/billing/invoices?q=…&plan=term&status=overdue&school=<id>`                    |
| Subscriptions, payments, renewals (02/08) | `/billing/subscriptions`, `/billing/payments`, `/billing/renewals`              |
| An invoice (02/14)                        | `/billing/invoices/KE-2026-0315`                                                |
| Team & access (02/10)                     | `/team`                                                                         |
| Audit log (02/17)                         | `/audit-log?q=…&who=system&category=payments&since=2026-11-01&until=…`          |
| Backups & restores (Phase 11)             | `/backups?school=<id>&kind=manual&status=failed`, `/backups?view=restores`      |
| One restore, with its log                 | `/backups/restores/<id>` (checked every 2 seconds while it runs)                |
| Settings (02/18)                          | `/settings`, `/settings?tab=messaging` (also `payments`, `domains`, `security`) |

Demo times follow the API's rules: working days, 08:00–17:00 Ghana time, within 3 months. The
dialog crosses out the chosen host's other demos that day; if someone takes the slot first, the
API answers `host_unavailable` and the dialog says so.
