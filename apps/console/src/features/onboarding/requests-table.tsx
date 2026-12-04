"use client";

import { Badge } from "@repo/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Ellipsis, ExternalLink, PhoneCall, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/features/auth/session";
import { ago } from "@/lib/format";

import { useAssign, useTransition, type RequestItem } from "./api";
import { planBadge, STAGE_TONES } from "./stages";

export function requestPath(id: string): string {
  return `/onboarding/requests/${id}`;
}

function RowActions({ row }: { row: RequestItem }) {
  const router = useRouter();
  const { staff, can } = useSession();
  const assign = useAssign(row.id);
  const transition = useTransition(row.id);
  const manage = can("onboarding.manage");
  const mine = row.owner?.id === staff.id;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">Actions for {row.school_name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => router.push(requestPath(row.id))}>
          <ExternalLink aria-hidden="true" /> Open request
        </DropdownMenuItem>
        {manage && !mine && (
          <DropdownMenuItem disabled={assign.isPending} onSelect={() => assign.mutate("me")}>
            <UserRoundCheck aria-hidden="true" /> Assign to me
          </DropdownMenuItem>
        )}
        {manage && row.stage === "new" && (
          <DropdownMenuItem
            disabled={transition.isPending}
            onSelect={() => transition.mutate({ to: "contacted", expected: "new" })}
          >
            <PhoneCall aria-hidden="true" /> Mark as contacted
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle";

/** Join requests (02/11). The school name opens the request. */
export function RequestsTable({ rows, now }: { rows: RequestItem[]; now: Date }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[60rem] border-collapse text-left font-sans">
        <caption className="sr-only">Join requests from the website</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Contact
            </th>
            <th scope="col" className={th}>
              Students
            </th>
            <th scope="col" className={th}>
              Plan interest
            </th>
            <th scope="col" className={th}>
              Received
            </th>
            <th scope="col" className={th}>
              Stage
            </th>
            <th scope="col" className={th}>
              Owner
            </th>
            <th scope="col" className={th}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const plan = planBadge(row.plan);
            const place = [row.city, row.region].filter(Boolean).join(", ");
            return (
              <tr key={row.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={
                        row.stage === "new"
                          ? "mt-2 size-2 shrink-0 rounded-full bg-danger"
                          : "mt-2 size-2 shrink-0"
                      }
                    />
                    <div className="min-w-0">
                      <Link
                        href={requestPath(row.id)}
                        className="text-body-sm font-bold text-ink underline-offset-2 hover:underline"
                      >
                        {row.school_name}
                      </Link>
                      <p className="text-caption text-muted">
                        {row.reference}
                        {place && ` · ${place}`}
                      </p>
                    </div>
                  </div>
                </td>
                <td className={td}>
                  <p className="text-body-sm font-semibold text-ink">{row.contact_name}</p>
                  {row.contact_role_label && (
                    <p className="text-caption text-muted">{row.contact_role_label}</p>
                  )}
                </td>
                <td className={`${td} text-body-sm whitespace-nowrap text-ink`}>
                  {row.student_band_label || "—"}
                </td>
                <td className={td}>
                  <Badge tone={plan.tone}>{plan.label}</Badge>
                </td>
                <td className={`${td} text-body-sm whitespace-nowrap text-ink`}>
                  <time dateTime={row.received_at}>{ago(row.received_at, now)}</time>
                </td>
                <td className={td}>
                  <Badge tone={STAGE_TONES[row.stage]}>{row.stage_label}</Badge>
                </td>
                <td className={`${td} text-body-sm text-ink`}>
                  {row.owner ? (
                    row.owner.full_name
                  ) : (
                    <>
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">Unassigned</span>
                    </>
                  )}
                </td>
                <td className={`${td} text-right`}>
                  <RowActions row={row} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
