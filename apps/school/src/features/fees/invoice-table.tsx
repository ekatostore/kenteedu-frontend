"use client";

import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import Link from "next/link";

import { dayMonth, toAmount } from "@/lib/format";

import type { InvoiceRow } from "./api";
import { INVOICE_STATUS } from "./fees";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";
const number = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 2 });

/** Invoice rows (08/01): number, student and class, amounts, due date and status. */
export function InvoiceTable({ rows, caption }: { rows: InvoiceRow[]; caption: string }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[52rem] border-collapse text-left font-sans">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              Invoice
            </th>
            <th scope="col" className={th}>
              Student
            </th>
            <th scope="col" className={`${th} text-right`}>
              Amount
            </th>
            <th scope="col" className={`${th} text-right`}>
              Paid
            </th>
            <th scope="col" className={`${th} text-right`}>
              Balance
            </th>
            <th scope="col" className={th}>
              Due
            </th>
            <th scope="col" className={th}>
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0">
              <th scope="row" className={`${td} font-normal`}>
                <Link
                  href={`/fees/invoices/${row.id}`}
                  className="font-bold text-success underline-offset-2 hover:underline"
                >
                  {row.number}
                </Link>
              </th>
              <td className={td}>
                <span className="flex items-center gap-3">
                  <Avatar name={row.student.full_name} size="sm" />
                  <span className="flex flex-col">
                    <span className="font-bold">{row.student.full_name}</span>
                    <span className="text-caption text-muted">{row.class_name}</span>
                  </span>
                </span>
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {number.format(toAmount(row.total))}
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {number.format(toAmount(row.paid))}
              </td>
              <td className={`${td} text-right font-bold tabular-nums`}>
                {number.format(toAmount(row.balance))}
              </td>
              <td className={`${td} text-ink-soft`}>{row.due_on ? dayMonth(row.due_on) : "—"}</td>
              <td className={td}>
                <Badge tone={INVOICE_STATUS[row.status] ?? "neutral"}>
                  {row.status === "overdue" && row.days_late > 0
                    ? `Overdue ${row.days_late}d`
                    : row.status_label || row.status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
