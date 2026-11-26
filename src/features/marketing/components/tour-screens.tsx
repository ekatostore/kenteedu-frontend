import { Bell, CircleCheck, Download, Send } from "lucide-react";
import type { ReactNode } from "react";

import { schoolHost } from "@/lib/tenant";
import { cn } from "@/lib/utils";

import { AppTabBar, BrowserFrame, MiniBar, PhoneFrame } from "./device-frames";

/*
 * Illustrations for the product tour. Made-up school, pupils and figures throughout.
 * Each frame is announced as a single image with the description from content/tour.ts.
 */

const ADDRESS = schoolHost("northbridge");

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-line bg-surface-raised p-3.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CardLabel({ children }: { children: ReactNode }) {
  return (
    <span className="truncate text-micro font-bold tracking-wide whitespace-nowrap text-muted uppercase">
      {children}
    </span>
  );
}

function StatValue({ children }: { children: ReactNode }) {
  return (
    <span className="font-display text-[1rem] leading-tight font-bold whitespace-nowrap tabular-nums @md:text-[1.125rem] @4xl:text-[1.375rem]">
      {children}
    </span>
  );
}

function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2);
  return (
    <span
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-micro font-bold text-ink-soft",
        className,
      )}
    >
      {letters}
    </span>
  );
}

/* ── Head teacher ─────────────────────────────────────────────────────── */

const attendanceByClass = [
  { name: "KG 2", value: 96 },
  { name: "P4", value: 92 },
  { name: "P6", value: 95 },
  { name: "JHS 1", value: 93 },
  { name: "JHS 2", value: 88 },
  { name: "JHS 3", value: 97 },
];

export function HeadTeacherScreen({ description }: { description: string }) {
  return (
    <BrowserFrame address={`${ADDRESS}/dashboard`} description={description} activeNav={0}>
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <CardLabel>Term 1 · Week 6</CardLabel>
            <p className="font-display text-title font-bold">Good morning, Mrs Mensah</p>
          </div>
          <span className="rounded-full bg-success-soft px-2.5 py-1 text-micro font-bold text-success-ink">
            Mon 18 Nov
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3">
          <Card>
            <CardLabel>Attendance</CardLabel>
            <StatValue>94%</StatValue>
            <span className="text-micro text-success-ink">Up 2% on last week</span>
          </Card>
          <Card>
            <CardLabel>Fees collected</CardLabel>
            <StatValue>GH₵ 182,450</StatValue>
            <MiniBar value={76} />
            <span className="text-micro text-muted">76% of GH₵ 240,000</span>
          </Card>
          <Card className="col-span-2 @lg:col-span-1">
            <CardLabel>Report cards</CardLabel>
            <StatValue>12 of 14</StatValue>
            <MiniBar value={86} className="bg-accent" />
            <span className="text-micro text-muted">classes ready</span>
          </Card>
        </div>

        <div className="grid gap-3 @lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardLabel>Attendance by class</CardLabel>
            <ul className="flex flex-col gap-2">
              {attendanceByClass.map((row) => (
                <li key={row.name} className="grid grid-cols-[3rem_1fr_2.5rem] items-center gap-2">
                  <span className="text-micro font-bold text-ink-soft">{row.name}</span>
                  <MiniBar value={row.value} className={row.value < 90 ? "bg-accent" : undefined} />
                  <span className="text-right text-micro tabular-nums">{row.value}%</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardLabel>Needs attention</CardLabel>
            <ul className="flex flex-col gap-2 text-caption">
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />6 pupils absent
                in JHS 2B
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-danger" />
                41 pupils owe over GH₵ 500
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-info-ink" />
                P5 exam scores not entered
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </BrowserFrame>
  );
}

/* ── Teacher ──────────────────────────────────────────────────────────── */

const register = [
  { name: "Abena Asare", present: true },
  { name: "Kofi Boateng", present: true },
  { name: "Esi Mensah", present: false },
  { name: "Kwame Owusu", present: true },
  { name: "Adwoa Darko", present: true },
  { name: "Yaw Appiah", present: false },
];

export function TeacherScreen({ description }: { description: string }) {
  return (
    <PhoneFrame description={description} statusBarClassName="bg-brand text-white">
      <div className="bg-brand px-4 pt-1 pb-4 text-white">
        <p className="text-[0.625rem] font-bold tracking-wide text-accent uppercase">
          Mon 18 Nov · Morning
        </p>
        <p className="font-display text-title font-bold">JHS 1A register</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <span className="rounded-lg bg-white/10 py-1.5">
            <span className="block text-title font-bold tabular-nums">31</span>
            <span className="text-[0.625rem] text-on-dark">Present</span>
          </span>
          <span className="rounded-lg bg-white/10 py-1.5">
            <span className="block text-title font-bold text-[#ffb4a8] tabular-nums">2</span>
            <span className="text-[0.625rem] text-on-dark">Absent</span>
          </span>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-line overflow-hidden bg-surface-raised">
        {register.map((pupil) => (
          <li key={pupil.name} className="flex items-center gap-2.5 px-4 py-[0.4375rem]">
            <Initials name={pupil.name} className="size-7" />
            <span className="min-w-0 flex-1 truncate text-caption font-semibold">{pupil.name}</span>
            <span
              className={cn(
                "relative h-5 w-9 shrink-0 rounded-full",
                pupil.present ? "bg-success" : "bg-danger",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-4 rounded-full bg-white shadow-sm",
                  pupil.present ? "right-0.5" : "left-0.5",
                )}
              />
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-1.5 border-t border-line bg-surface px-4 pt-3 pb-6">
        <span className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent text-caption font-bold text-accent-foreground">
          <CircleCheck className="size-4" aria-hidden="true" />
          Save register
        </span>
        <span className="text-center text-[0.625rem] text-muted">
          Parents of absent pupils get an SMS
        </span>
      </div>
    </PhoneFrame>
  );
}

/* ── Accounts office ──────────────────────────────────────────────────── */

type FeeStatus = "Paid" | "Part-paid" | "Owing";

const feeRows: { name: string; className: string; balance: string; status: FeeStatus }[] = [
  { name: "Ama Boateng", className: "JHS 2A", balance: "0.00", status: "Paid" },
  { name: "Kwame Asante", className: "P6", balance: "350.00", status: "Part-paid" },
  { name: "Yaw Ofori", className: "JHS 1B", balance: "1,200.00", status: "Owing" },
  { name: "Akosua Darko", className: "KG 2", balance: "0.00", status: "Paid" },
  { name: "Kojo Mensah", className: "P4", balance: "600.00", status: "Owing" },
];

const statusTone: Record<FeeStatus, string> = {
  Paid: "bg-success-soft text-success-ink",
  "Part-paid": "bg-warning-soft text-warning-ink",
  Owing: "bg-danger-soft text-danger-ink",
};

export function AccountsScreen({ description }: { description: string }) {
  return (
    <BrowserFrame address={`${ADDRESS}/fees`} description={description} activeNav={3}>
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-title font-bold">Fees · Term 1</p>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-micro font-bold text-white">
            <Send className="size-3" aria-hidden="true" />
            Remind 41 parents
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 @md:grid-cols-3">
          <Card>
            <CardLabel>Collected today</CardLabel>
            <StatValue>GH₵ 6,820</StatValue>
            <span className="text-micro text-muted">23 payments</span>
          </Card>
          <Card>
            <CardLabel>Mobile Money</CardLabel>
            <StatValue>87%</StatValue>
            <MiniBar value={87} className="bg-accent" />
          </Card>
          <Card className="col-span-2 @md:col-span-1">
            <CardLabel>Outstanding</CardLabel>
            <StatValue>GH₵ 57,550</StatValue>
            <span className="text-micro text-muted">across 96 pupils</span>
          </Card>
        </div>

        <div className="overflow-hidden rounded-xl border border-line">
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 bg-surface-muted px-3.5 py-2 text-micro font-bold text-muted uppercase @md:grid-cols-[1fr_5rem_6rem_6rem]">
            <span>Pupil</span>
            <span className="hidden @md:block">Class</span>
            <span className="text-right">Balance</span>
            <span className="text-right">Status</span>
          </div>
          <ul className="divide-y divide-line bg-surface-raised">
            {feeRows.map((row) => (
              <li
                key={row.name}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3.5 py-2 text-caption @md:grid-cols-[1fr_5rem_6rem_6rem]"
              >
                <span className="truncate font-semibold">{row.name}</span>
                <span className="hidden text-muted @md:block">{row.className}</span>
                <span className="text-right tabular-nums">GH₵ {row.balance}</span>
                <span className="text-right">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-micro font-bold",
                      statusTone[row.status],
                    )}
                  >
                    {row.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </BrowserFrame>
  );
}

/* ── Parent ───────────────────────────────────────────────────────────── */

const results = [
  { subject: "Mathematics", score: 84, grade: 2 },
  { subject: "English Language", score: 78, grade: 3 },
  { subject: "Science", score: 88, grade: 2 },
];

export function ParentScreen({ description }: { description: string }) {
  return (
    <PhoneFrame description={description}>
      <div className="flex items-center gap-2.5 px-4 pt-1 pb-3">
        <Initials name="Efua Owusu" className="size-9 bg-accent text-accent-foreground" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.625rem] text-muted">Good morning, Mrs Owusu</p>
          <p className="truncate text-caption font-bold">Efua · JHS 2A</p>
        </div>
        <span className="relative inline-flex size-8 items-center justify-center rounded-full bg-surface-muted">
          <Bell className="size-4 text-ink-soft" aria-hidden="true" />
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger ring-2 ring-surface" />
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden px-3">
        <div className="flex flex-col gap-2 rounded-2xl bg-brand p-3.5 text-white">
          <span className="text-[0.625rem] font-bold tracking-wide text-on-dark uppercase">
            Fees balance · Term 1
          </span>
          <span className="font-display text-display-md font-bold tabular-nums">GH₵ 450.00</span>
          <span className="flex min-h-9 items-center justify-center rounded-xl bg-accent text-caption font-bold text-accent-foreground">
            Pay with MoMo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Card className="gap-1 p-2.5">
            <CardLabel>Attendance</CardLabel>
            <span className="text-title font-bold tabular-nums">97%</span>
            <MiniBar value={97} />
          </Card>
          <Card className="gap-1 p-2.5">
            <CardLabel>Average</CardLabel>
            <span className="text-title font-bold tabular-nums">84.8</span>
            <span className="text-[0.625rem] text-muted">3rd of 38</span>
          </Card>
        </div>

        <Card className="gap-1.5 p-3">
          <div className="flex items-center justify-between">
            <CardLabel>Term 1 results</CardLabel>
            <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-success-ink">
              <Download className="size-3" aria-hidden="true" />
              Report
            </span>
          </div>
          <ul className="flex flex-col gap-1">
            {results.map((row) => (
              <li
                key={row.subject}
                className="flex items-center justify-between gap-2 text-caption"
              >
                <span className="truncate">{row.subject}</span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-bold">{row.score}</span>
                  <span className="text-muted"> · {row.grade}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <AppTabBar items={["Home", "Results", "Fees", "Messages"]} active={0} />
    </PhoneFrame>
  );
}
