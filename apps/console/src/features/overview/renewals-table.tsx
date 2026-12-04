import { Avatar } from "@repo/ui/avatar";
import { Badge, type BadgeProps } from "@repo/ui/badge";

import { cedis, dayMonth } from "@/lib/format";

import type { Renewal } from "./api";

const statusTone: Record<Renewal["status"], NonNullable<BadgeProps["tone"]>> = {
  paid: "success",
  invoice_sent: "info",
  due_soon: "warning",
  overdue: "danger",
};

export function PlanBadge({ plan }: { plan: { label: string; per: string } }) {
  return (
    <Badge tone={plan.per === "year" ? "brand" : "accent"}>
      {plan.label.replace(/ plan$/i, "")}
    </Badge>
  );
}

/** Upcoming renewals (02/02): the next 30 days, with each school's next invoice. */
export function RenewalsTable({ renewals }: { renewals: Renewal[] }) {
  if (renewals.length === 0) {
    return (
      <p className="py-6 font-sans text-body-sm text-muted">No renewals in the next 30 days.</p>
    );
  }
  return (
    <div className="relative -mx-2 overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
        <caption className="sr-only">Schools renewing in the next 30 days</caption>
        <thead>
          <tr className="border-b border-line text-micro font-bold tracking-[0.08em] text-muted uppercase">
            <th scope="col" className="px-2 py-3">
              School
            </th>
            <th scope="col" className="px-2 py-3">
              Plan
            </th>
            <th scope="col" className="px-2 py-3">
              Renews
            </th>
            <th scope="col" className="px-2 py-3 text-right">
              Amount
            </th>
            <th scope="col" className="px-2 py-3">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {renewals.map((renewal) => (
            <tr key={renewal.school.id} className="border-b border-line last:border-0">
              <td className="px-2 py-3.5">
                <div className="flex items-center gap-3">
                  <Avatar name={renewal.school.name} colorKey={renewal.school.slug} />
                  <div className="min-w-0">
                    <p className="text-body-sm font-semibold text-ink">{renewal.school.name}</p>
                    <p className="text-caption text-muted">{renewal.school.slug}</p>
                  </div>
                </div>
              </td>
              <td className="px-2 py-3.5">
                <PlanBadge plan={renewal.plan} />
              </td>
              <td className="px-2 py-3.5 text-body-sm whitespace-nowrap text-ink">
                {dayMonth(renewal.renews_on)}
              </td>
              <td className="px-2 py-3.5 text-right text-body-sm font-semibold whitespace-nowrap text-ink tabular-nums">
                {renewal.amount === null ? "—" : cedis(renewal.amount)}
              </td>
              <td className="px-2 py-3.5">
                <Badge tone={statusTone[renewal.status]}>{renewal.status_label}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
