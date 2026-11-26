import { Check } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";

import { KenteStripe } from "@/components/brand/kente-stripe";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatGhanaPhone, formatLongDate, formatShortDate } from "@/lib/ghana";
import { cn } from "@/lib/utils";

import { callTimes, optionLabel } from "../options";
import type { JoinRequest } from "../schema";
import type { JoinRequestReceipt } from "../submit";

function nextContactSentence(data: JoinRequest): string {
  const phone = formatGhanaPhone(data.phone);
  const time = optionLabel(callTimes, data.preferredTime)?.split(" (")[0]?.toLowerCase();
  const when = data.preferredDate
    ? ` on ${formatLongDate(data.preferredDate)}, in the ${time}`
    : " within one working day";

  switch (data.contactMethod) {
    case "visit":
      return `will call you on ${phone}${when} to arrange a visit to your school`;
    case "online":
      return `will email ${data.email}${when} with a link for your online demo`;
    default:
      return `will call you on ${phone}${when}`;
  }
}

export interface SuccessPanelProps {
  data: JoinRequest;
  receipt: JoinRequestReceipt;
  headingRef?: Ref<HTMLHeadingElement>;
}

/** Replaces the form after a successful request ("Request received" design). */
export function SuccessPanel({ data, receipt, headingRef }: SuccessPanelProps) {
  const timeline = [
    { title: "Request received", when: "Today", done: true },
    {
      title: "Call with our team",
      when: data.preferredDate ? formatShortDate(data.preferredDate) : "Within 1 working day",
      done: false,
    },
    { title: "School created", when: "After your call", done: false },
    { title: "Admin invited", when: "Same day", done: false },
  ];

  return (
    <section
      aria-labelledby="success-title"
      className="mx-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-line bg-surface-raised shadow-lg"
    >
      <div className="flex flex-col items-center gap-5 px-6 py-11 text-center sm:px-11">
        <span className="inline-flex size-18 items-center justify-center rounded-full bg-success-soft text-success">
          <Check aria-hidden="true" strokeWidth={3} className="size-9" />
        </span>
        <h2
          id="success-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-display-lg focus-visible:outline-none"
        >
          Thank you, {data.fullName}!
        </h2>
        <p className="max-w-xl text-lead text-muted">
          We’ve received the request for <strong className="text-ink">{data.schoolName}</strong>.
          Our onboarding team has been notified and {nextContactSentence(data)}.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Badge>Reference {receipt.reference}</Badge>
          {/* TODO(backend): only claim this once the API sends the confirmation. */}
          <Badge tone="success">Confirmation sent by SMS and email</Badge>
        </div>
      </div>

      <ol className="grid gap-5 border-t border-line bg-surface-subtle px-6 py-7 sm:grid-cols-4 sm:px-11">
        {timeline.map((item, index) => (
          <li key={item.title} className="flex flex-col gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-7.5 items-center justify-center rounded-full border-2 text-caption font-extrabold",
                item.done
                  ? "border-success bg-success text-white"
                  : "border-field bg-surface-raised text-muted",
              )}
            >
              {item.done ? <Check strokeWidth={3} className="size-4" /> : index + 1}
            </span>
            <span className="text-label">
              {item.title}
              {item.done && (
                <>
                  {" "}
                  <span className="sr-only">(done)</span>
                </>
              )}
            </span>
            <span className="text-caption text-muted">{item.when}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap justify-center gap-2.5 px-6 pt-6 pb-9">
        <Button asChild variant="outline">
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild variant="brand">
          <Link href="/pricing">See pricing</Link>
        </Button>
      </div>
      <KenteStripe size="lg" />
    </section>
  );
}
