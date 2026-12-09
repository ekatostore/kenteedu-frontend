# School app (`apps/school`)

The app each school uses on its own address, `<school>.<NEXT_PUBLIC_TENANT_ROOT_DOMAIN>`
(e.g. `northbridge.kenteedu.com`): sign-in, dashboards, people, academics, communication,
fees and settings. Admins, teachers, parents and students all use it; the sidebar and pages
follow each person's role and the modules their school has on.

## Running it locally

1. Start the API (`school-platform-api`) on port 8000 with `python manage.py runserver`.
2. From the frontend root: `bun install` once, then `bun run dev:school`.
3. Open a school at **http://akwaaba-demo.localhost:3002** (the demo school made by the
   API's `python manage.py seed_demo`, or any school that exists in your API). Chrome, Edge
   and Firefox send `*.localhost` to your own computer without any setup.

The defaults work locally; `.env.example` lists what can be set.

## How it talks to the API

- The browser only calls `/api/*` on the school's own address. `next.config.ts` forwards it
  to `API_ORIGIN` (server-only), adding `X-Forwarded-Host`, from which the API finds the
  school (backend `apps/tenancy/middleware.py`). So the session and CSRF cookies belong to
  that school alone, and no CORS is needed.
- The API must trust that header: `USE_X_FORWARDED_HOST` is on in production and, since this
  stage, in local development too.
- If the API refuses the whole school (no school at the address, still being set up,
  suspended, being updated), that's all the app shows.

## Signing in

- **Password** (03/02) with "Keep me signed in", or a **one-time code by SMS**.
- **Two-step** (03/12) by SMS or an authenticator app, with "Trust this device for 30 days".
- **Forgot password** (03/10): a link by email, or a code by SMS that opens the next step.
- **Set a new password** (03/11) from `/reset-password?token=…`, with the live checklist
  (the API adds "Not used before").
- **Accept an invitation** (03/09) from `/accept-invitation?token=…`. Admins go on to
  `/setup`, everyone else to the dashboard.
- Any request that finds the session over sends the person to `/sign-in?next=…&ended=1`.

## Layout

| Folder                           | What                                                                                |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `src/app/(auth)`                 | Sign-in, forgot and reset password, accept an invitation                            |
| `src/app/(app)`                  | Everything after sign-in, inside the shell (`AppGate`)                              |
| `src/app/(setup)`                | The setup wizard, full screen, outside the shell (`SetupGate`)                      |
| `src/features/auth`              | The school API's sign-in calls, the session (`useSession`), permissions             |
| `src/features/shell`             | Sidebar, top bar, banners, 403 / module-off / 404 pages, placeholders               |
| `src/features/profile`           | My profile & account security (09/10)                                               |
| `src/features/setup`             | The six-step setup wizard and launch (03/03–08)                                     |
| `src/features/settings`          | Settings: General, Modules, Users, Roles, Audit log, Recycle bin, Integrations (09) |
| `src/features/billing`           | Subscription, renew or change plan, Paystack return, read-only (09/07–09)           |
| `src/features/school`            | The school behind this address (name, logo), and "school unavailable" pages         |
| `src/features/students`          | Students: list, profile, enrollment and edit, transfer / withdraw (05/01–03, 09)    |
| `src/features/staff`             | Teachers & staff: list, profile, add and edit, status (05/04, 05/05, 05/10)         |
| `src/features/guardians`         | Parents & guardians: list, bulk portal invites, edit, link, add (05/06, 05/11)      |
| `src/features/import`            | Import students from Excel or CSV: upload, match columns, fix rows, import (05/07)  |
| `src/features/promotion`         | Promote students at year end, marks, undo (05/08)                                   |
| `src/features/id-cards`          | Student ID cards: preview, PDF download and print (05/12)                           |
| `src/features/academic-setup`    | Academic setup: years & terms, departments, grading scales (06/01, 06/15)           |
| `src/features/classes`           | Classes & sections, add class / grade level, class detail (06/02, 06/09, 06/10)     |
| `src/features/exams`             | Assessments, the gradebook and results approval (06/06, 06/07, 06/16)               |
| `src/features/report-cards`      | Report cards: a class's cards, remarks, publishing, families' cards (06/08)         |
| `src/features/announcements`     | Announcements feed and the compose form (07/01, 07/02)                              |
| `src/features/notifications`     | Notifications centre and notification settings (07/03)                              |
| `src/features/message-templates` | SMS, email and app message templates (07/06)                                        |
| `src/features/dashboard`         | The four dashboards: admin, teacher, parent, student (04/01–05)                     |

Permissions come from `GET /api/v1/me/` as `{"students": ["view", "export"], …}`, already
without the modules a school has turned off. `useSession().access(module)` tells
"allowed", "module_off" (03/15) and "denied" (03/14) apart; `RequiresAccess` and
`PlaceholderPage` show the right page.

## Build stages

- **F2:** the app, sign-in (03/02, 03/09–12), the shell with the sidebar for each role, the
  banners (subscription, setup, two-step), 403 / module off / 404 (03/13–15), My profile &
  security (09/10). Every other link opens a placeholder that already checks access.
- **F2b:** the marketing site's sign-in hands over to the school's address.
- **F3a:** the setup wizard (03/03–08). Until the school launches, anyone who
  can edit settings is taken to `/setup` (My profile stays open). Each step has Save as
  draft (no required fields, step not ticked) and Continue. On step 4, templates, levels and
  sections save at once; departments save with Continue. Launch sends the team's
  invitations and shows who got one.
- **F3b:** Settings → General (09/02), Modules (09/01), Users (09/03) with
  Invite users (09/11), Roles & permissions (09/04). Each tab is its own address and shows
  only to roles that may open it. Modules switch on or off at once; General saves only what
  changed; Users keeps its filters in the address and acts on several people at once.
- **F3c:** Settings → Subscription (09/07): the plan, plan cards with "Switch at
  renewal", billing history with PDFs, billing details and SMS used. Renew or change plan
  (09/08) quotes from the API as you choose; Mobile Money and card go to Paystack's own page,
  which comes back to `/settings/subscription?checkout=<reference>` to confirm the payment;
  bank transfer emails the invoice and shows the bank details. While read-only (09/09) the
  dashboard shows what's paused and how to renew.
- **F4a:** the dashboards (04/01–05). `GET /api/v1/dashboard/` picks the
  dashboard for the role; widgets the role can't see, or whose module is off, aren't sent, so
  they don't show. Parents switch children with `?child=<id>`. It refreshes every 5 minutes.
- **F4b:** students. The list keeps its filters in the address and exports
  them as CSV; the profile has Overview, Guardians, Attendance and Results tabs (each shows
  only to roles that may see it); the enrollment form saves a draft (Pending) or enrolls, with
  up to two guardians, new or found by name, phone or child; Edit uses the same form without
  the guardians, which are managed on the profile. Transfer / withdraw and Restore are dialogs.
- **F4c:** staff and guardians. The staff list has tabs (All, Teaching,
  Non-teaching, Invitations, Former) with counts, and keeps its filters in the address. Add
  staff can give a role, which sends an invitation to sign in, and set the class teacher and
  subjects taught; the profile has Overview, Teaching and Access tabs, with on leave, former
  and back again as dialogs. Guardians: search by name, phone, email or child, filter by
  portal status, tick several to invite them to the parent portal, and edit, link to another
  student or invite from each row. Add guardian links one guardian to several children.
- **F4d:** import, promotion and ID cards. Import keeps the import's id and step
  in the address, so a reload carries on; columns save as they're chosen, rows are fixed (a
  class list, M/F, a date) or skipped one at a time, and the job is checked every 2 seconds
  until it reports what was imported and what was left out. Promotion previews class by class
  (rule, pass mark and years in the address), adds up the plan on screen, and asks before it
  starts; marked students (repeat, leave, promote anyway) win over the rule; a finished
  promotion can be undone until the new year has attendance or results. ID cards preview a
  class's first eight cards and download or open the API's PDF to print. Promote and ID cards
  are under More on the Students list.
- **F5a:** academic setup and classes. Academic setup has tabs as addresses:
  Years & terms (the years table, the focus year's terms, New academic year and Manage on
  their own pages, closed years read-only), Departments (cards with head, add, edit, delete)
  and Grading scales (the list beside an editor that checks 0–100 is covered once and the
  weights add up to 100, which levels use it, rounding and the default). Classes & sections
  groups classes by grade level with stage chips and a search in the address; grade levels
  and sections are added, edited and deleted in dialogs. A class's page shows its students
  (search, export, pages) and its subjects and teachers. "Add student" on a class starts the
  enrollment form with that class chosen (`/students/new?class=<id>`).
- **F5b:** subjects and the timetable. Subjects has the catalogue (search and
  department filter on screen), Add / Edit subject with the levels it's taught in, Import
  template (adds a standard list, never removes), and the class–subject–teacher table for the
  class in the address (`?class=`), which saves only the rows that changed and says which
  subjects need attention. The timetable shows a class's week (or a teacher's) by week or by
  day; editors work on a draft: pick up or drag an unscheduled lesson onto a free slot, move a
  lesson (onto another to swap), take one off, auto-fill, publish (refused while a teacher is
  booked twice), discard or clear. The school day (days and periods) has its own page. Print
  hides the sidebar and controls. A class's page gains a Timetable tab.
- **F5c:** attendance. Take attendance keeps the class, date and session in the
  address; each student has P / A / L / E (radio buttons) and a note, the summary counts what's
  on screen, "Mark the rest present" fills the gaps, and Save draft / Submit register send it
  (Submit needs every student marked; the SMS to absent students' guardians is ticked by the
  school's default). Submitted registers can be changed by those allowed to, within the
  school's window. History lists a class's registers; Reports has the four figures, weekly and
  weekday charts, the students below the follow-up line with their guardian's phone, CSV
  export, print and the attendance settings. Parents and students see each child's
  attendance. A class's page gains an Attendance tab and figure.
- **F5d:** assessments, the gradebook and results approval. Assessments lists
  the term's tests and exams with search and status in the address, how far scoring has got,
  and New / Edit / Delete (only without scores) in a dialog that picks levels or classes and
  saves as a draft or creates it open. The gradebook opens one class and subject
  (`?class=&subject=&term=`): type a score, AB or EX in each cell (Enter moves down), and
  changes save a moment after you stop typing; cells above the maximum are outlined in red.
  Import from Excel (admission number and assessment columns), Export, Save draft and Submit
  for approval are in the bar at the bottom; a sent-back sheet shows the head's note.
  Whole-school staff approve or send back from the gradebook or from Results approval, which
  counts each state, approves several at once and emails reminders to teachers who haven't
  submitted. The teacher's Gradebook link and dashboard button open `/exams/gradebook`.
- **F5e:** report cards and the exam timetable. Report cards
  (`/report-cards?class=&student=&term=`) show one student's card as it prints, with the
  class and student pickers, previous / next, and how many remarks are written. The class
  teacher (or whole-school staff) writes conduct, interests, the remark and "promoted to"
  beside the card, with Save and next; the head's remark is for whole-school staff. Print
  class opens the API's PDF of every card; Download PDF saves one. Whole-school staff publish
  a class's cards to parents (once every subject is approved), optionally telling each primary
  guardian, and can unpublish to make corrections. Parents and students see their published
  cards at `/report-cards`, each at `/report-cards/<student>?term=` (the link in the "Report
  card ready" message). The exam timetable (`/exams/timetable?assessment=&group=&venue=`)
  lays papers out by date, time and level with invigilators, shows the clash check, and lets
  whole-school staff add, change and delete papers and publish it. A class's page gains a
  Results tab.
- **F5f:** close term and the new year (06/12). Years & terms marks closed terms
  and offers "Close <term>" for the current year's first open term and "Reopen" for the last
  closed one. Close term (`/academic-setup/close-term?term=<id>`) runs the API's checks
  (registers, grades, report cards, next term's fees invoices) with links to fix them, then
  Carry over (the next term's dates, or the new year from the draft years, and whether to keep
  timetables and teachers), then Confirm. Warnings don't block: "Close term anyway". Closing
  the year's last term makes the new year current; Promote students comes next. Needs the
  API change that adds `closed_at` to each term in `GET academics/years/`.
- **F6a:** announcements, notifications and message templates. The feed
  (`/announcements?audience=&q=&page=`) shows pinned posts first, who it went to, the
  channels and, for the office, "Read by n of m"; posts on screen for a moment count as read.
  Beside it: scheduled posts and drafts, and Reach (sent this month, average read rate, SMS
  credits). New announcement (`/announcements/new`, drafts at `/announcements/<id>/edit`):
  title, message (with the SMS length), a PDF or image up to 10 MB, the audience (everyone,
  staff, parents, students or chosen classes, with their parents and class teachers), the
  channels with who each reaches and the SMS credits, send now or schedule (up to 90 days),
  and pin. Sending asks first, showing the numbers. Teachers send in-app to their own classes
  (the API's rule). The bell shows a red dot for unread notifications (checked every
  minute); `/notifications?show=` lists them by day with filters, marks one or all as read,
  and keeps each person's in-app / SMS / email settings. Message templates
  (`/announcements/templates?template=`) edit each template's SMS, email and app text with
  insertable placeholders, a live preview with sample values, "Send automatically" and "Send
  test to me"; editing needs `settings.edit`.
- **F6b:** messages and chat (the optional Messaging module). `/messages`
  lists conversations (tabs All, Parents, Staff, Groups, and a search in the address) with
  unread counts, checked every 30 seconds; `/messages/<id>` opens one beside the list (on a
  phone, on its own), checked every 10 seconds, with earlier messages on request, files (PDF
  or image up to 10 MB) and Enter to send. New message: a direct message to anyone the API
  lets you reach, or (staff) a group chat with people found by name and quick-add groups,
  optionally admins-only. The people button shows who's in it; group admins add and remove
  people, anyone can leave a group. The sidebar's Messages link shows the unread count.
- **F6c:** fees (the optional Fees module), for staff who see the whole school.
  The overview (`/fees?term=`) has expected, collected, outstanding and today's figures, the
  term's fee items by structure, collection by structure and the invoices still owing, with
  Send reminders (every overdue invoice, at most once a day each) and Record payment. Fee
  structures (`/fees/structures`) list each term's structures; New / Edit (08/11) set the name,
  term, grade levels, due date, items (amount, required or optional, who pays) and payment
  rules, saved as a draft or active; once invoiced, only the name, due date and rules change.
  Copy to another term makes a draft. Invoices (`/fees/invoices`) filter by term, status,
  class and search, export CSV, and open one (`/fees/invoices/<id>`: lines, payments, PDF,
  reminder, cancel). Generate term invoices previews by structure, then makes them in the
  background and shows progress. Record a payment (`/fees/payments/new?invoice=`) finds an
  owing invoice, checks the amount, method, network and reference like the API, shows the
  receipt as it fills in, and offers the receipt PDF afterwards. Payments (`/fees/payments`)
  filter and export, with receipts, send again and reverse. Needs the API change that adds
  `GET fees/terms/`.
- **F6d:** discounts, defaulters, payment plans and the parents' fees view.
  Discounts & scholarships (`/fees/discounts?discount=`) has the term's figures, every
  discount with its value and students, Approve for School Admins when scholarship students
  are waiting, and a side form to add or change one (kind, percentage or amount, tuition or
  all fees, chosen students for a scholarship, the early-payment date, from / until terms,
  approval, active). Defaulters (`/fees/defaulters`) has the four figures, filters in the
  address, ticks to send reminder SMS, a payment plan for one student, export and print. A
  payment plan (also on an invoice) splits the balance into monthly instalments and checks
  them like the API. Parents get their children's balances, invoices and receipts on
  `/fees`, and `/parent/fees/<invoice>` (where the fee messages link) shows one invoice.
  Close term's fees check now links to Generate term invoices.
- **F6e:** reports and analytics. `/reports` lists the reports the role may
  download (the API's catalogue, by section, with a search); each opens with the term, class,
  whole-term or whole-year choice and CSV or PDF it takes, then downloads (or opens a PDF to
  print). `/reports/scheduled` emails a CSV report weekly or monthly to up to 10 addresses,
  with change, send now and stop. The sidebar shows Reports & Analytics to anyone who may
  export from students, exams, attendance or fees.
- **F7a:** the last Settings tabs, with new API endpoints. Audit log
  (`audit_log` permission) lists who did what with search, User, Action and date filters,
  partly hidden addresses and Export log (CSV). Recycle bin lists what was deleted in the
  last 30 days, with search and Type, and restores or deletes for good (one at a time or
  ticked); a grade level comes back with its classes, and anything that can't come back
  or go says why. Integrations shows the Arkesel sender (credits, this month's SMS, Send
  test SMS), the Resend sender, and that Google/Microsoft sign-in isn't available yet.
- **F7c (this stage):** class teachers and subject teachers. Teachers see only the classes
  they lead or teach in. Only a class's class teacher takes its registers (whole-school staff
  can stand in, and the register says so); the class page's Attendance and Results tabs, a
  student's Attendance and Results, and report cards are for the class teacher. A subject
  teacher sees the class list, profiles and guardians, and the gradebooks of their own
  subjects; a class teacher sees every subject's gradebook for their class.
- **F7b:** parents pay fees online, with new API endpoints. A School Admin sets
  where the money goes on Settings → Integrations (Mobile Money or a bank, confirmed with
  their password), and can change it or turn it off. Parents see "Pay" on each owing invoice
  and "Pay online" on the invoice page: the balance, an early-payment price or the next
  instalment, or another amount when part payments are allowed, by Mobile Money or card.
  Paystack's own page takes the payment and sends them back to the invoice, which checks
  it (every 4 seconds for a minute while it's waiting). Staff see "paid online" on
  payments, and any money that couldn't go on its invoice on the invoice and on
  Integrations.
- **Next:** the planned screens with an API are all built. Optional modules without an API
  (library, transport, hostel, inventory, discipline, health, documents, multi-campus) wait
  for the API.

Not built yet (no API): "Import from
Excel", Campus and "Link to staff record" on Invite users; "Full backup (ZIP)" on General.
Also not built: "Request access" on 03/14, profile photos, the Notifications and Language
tabs of My profile, the campus switcher (multi-campus has no API yet). On staff profiles:
the Timetable, Attendance, Documents and Activity tabs, and changing one person's permissions
(the API allows it; roles cover it for now).

## Pages

| Page                        | Address                                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Sign in (02, 12)            | `/sign-in?next=/students`                                                                                                    |
| Forgot password (10)        | `/forgot-password`                                                                                                           |
| Set a new password (11)     | `/reset-password?token=…`                                                                                                    |
| Accept an invitation (09)   | `/accept-invitation?token=…`                                                                                                 |
| Dashboard                   | `/dashboard`                                                                                                                 |
| My profile (09/10)          | `/profile`, `/profile?tab=security`                                                                                          |
| Setup (03/03–08)            | `/setup` (opens the step to do next)                                                                                         |
| Settings                    | `/settings` (opens the first tab you may see)                                                                                |
| Settings tabs               | `/settings/general`, `/settings/modules`, `/settings/users?q=&role=&status=&two_step=&page=`, `/settings/roles?role=teacher` |
| Subscription (09/07)        | `/settings/subscription` (`?checkout=<reference>` after Paystack)                                                            |
| Renew or change plan        | `/settings/subscription/renew?plan=yearly`                                                                                   |
| Audit log (09/05)           | `/settings/audit-log?q=&who=<user id or system>&category=fees&since=2026-11-01&until=&page=`                                 |
| Recycle bin (09/06)         | `/settings/recycle-bin?q=&type=class&page=`                                                                                  |
| Integrations (09/12)        | `/settings/integrations`                                                                                                     |
| Students (05/01)            | `/students?q=&class=&status=&gender=&page=`                                                                                  |
| Student profile (05/02)     | `/students/<id>?tab=guardians` (`attendance`, `results`)                                                                     |
| New / edit student (05/03)  | `/students/new`, `/students/<id>/edit`                                                                                       |
| Import students (05/07)     | `/students/import`, then `?id=<import>` (`&step=review`)                                                                     |
| Promote students (05/08)    | `/students/promote?from=<year>&to=<year>&rule=by_results&pass=50`                                                            |
| Print ID cards (05/12)      | `/students/id-cards?class=<id>&layout=card&side=both&qr=0`                                                                   |
| Academic setup (06/01)      | `/academic-setup`, `/academic-setup/departments`, `/academic-setup/grading?scale=<id>`                                       |
| Academic years              | `/academic-setup/years/new`, `/academic-setup/years/<id>`                                                                    |
| Close term (06/12)          | `/academic-setup/close-term?term=<id>` (without `term`, the current year's first open term)                                  |
| Announcements (07/01)       | `/announcements?audience=parents&q=&page=`                                                                                   |
| New announcement (07/02)    | `/announcements/new`, a draft: `/announcements/<id>/edit`                                                                    |
| Notifications (07/03)       | `/notifications?show=unread&page=` (`attendance`, `fees`, `academics`, `communication`, `system`)                            |
| Message templates (07/06)   | `/announcements/templates?template=<id>`                                                                                     |
| Messages (07/04)            | `/messages?tab=parents&q=`, one conversation: `/messages/<id>`                                                               |
| Fees (08/01)                | `/fees?term=<id>`                                                                                                            |
| Fee structures (08/11)      | `/fees/structures?term=<id>`, `/fees/structures/new`, `/fees/structures/<id>`                                                |
| Invoices (08/12)            | `/fees/invoices?term=&status=owing&class=&q=&page=`, `/fees/invoices/<id>`, `/fees/invoices/generate?term=`                  |
| Payments (08/02)            | `/fees/payments?method=&from=&to=&state=&q=`, record one: `/fees/payments/new?invoice=<id>`                                  |
| Discounts (08/13)           | `/fees/discounts?term=&discount=<id>`                                                                                        |
| Fee defaulters (08/14)      | `/fees/defaulters?class=&min_owed=500&days_late=30&promised=1&q=&page=`                                                      |
| Parents' fees               | `/fees`, one invoice: `/parent/fees/<invoice>` (back from Paystack: `?checkout=<reference>`)                                 |
| Reports (04/06)             | `/reports`, `/reports/scheduled`                                                                                             |
| Classes & sections (06/02)  | `/classes?group=jhs&q=`                                                                                                      |
| Class detail (06/09)        | `/classes/<id>?tab=subjects&q=&page=` (`tab=timetable`, `tab=attendance`, `tab=results`)                                     |
| Subjects (06/03)            | `/subjects?class=<id>`                                                                                                       |
| Timetable (06/04)           | `/timetable?class=<id>` (`view=teacher&teacher=<id>`, `layout=day&day=0`), `/timetable/school-day`                           |
| Take attendance (06/05)     | `/attendance?class=<id>&date=2026-11-23&session=afternoon`                                                                   |
| Register history            | `/attendance/history?class=<id>&start=&end=`                                                                                 |
| Attendance reports (06/13)  | `/attendance/reports?level=&class=&period=this_month` (`period=custom&start=&end=`)                                          |
| Exams & assessments (06/06) | `/exams?status=grading&q=&term=`                                                                                             |
| Gradebook (06/07)           | `/exams/gradebook?class=<id>&subject=<id>&term=`                                                                             |
| Results approval (06/16)    | `/exams/approval?tab=waiting&q=&term=` (`approved`, `returned`, `not_submitted`)                                             |
| Exam timetable (06/14)      | `/exams/timetable?assessment=<id>&group=jhs&venue=`                                                                          |
| Report cards (06/08)        | `/report-cards?class=<id>&student=<id>&term=`, one card: `/report-cards/<student>?term=<id>`                                 |
| Teachers & staff (05/04)    | `/staff?tab=teaching&q=&department=&role=&page=` (`non_teaching`, `invitations`, `former`)                                   |
| Staff profile (05/10)       | `/staff/<id>?tab=teaching` (`access`)                                                                                        |
| Add / edit staff (05/05)    | `/staff/new`, `/staff/<id>/edit`                                                                                             |
| Parents & guardians (05/06) | `/guardians?q=&portal=none&page=` (`active`, `invited`)                                                                      |
| Add guardian (05/11)        | `/guardians/new`                                                                                                             |
| Setup steps                 | `/setup/profile`, `/setup/academic-year`, `/setup/modules`, `/setup/classes`, `/setup/team`, `/setup/review`                 |
