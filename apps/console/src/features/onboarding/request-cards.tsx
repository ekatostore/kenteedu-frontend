import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { CreditCard, MessageCircle, Phone, Send } from "lucide-react";
import type { ReactNode } from "react";

import { shortDay } from "@/lib/format";
import { telHref, whatsappHref } from "@/lib/phone";

import type { RequestDetail } from "./api";

/** One fact in a card's grid: a small grey label over the value. Empty values are left out. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  if (children === "" || children === null || children === undefined) return null;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="font-sans text-caption text-muted">{label}</dt>
      <dd className="font-sans text-body-sm font-semibold break-words text-ink">{children}</dd>
    </div>
  );
}

function Facts({ children }: { children: ReactNode }) {
  return <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">{children}</dl>;
}

export function SchoolCard({ request }: { request: RequestDetail }) {
  return (
    <Card aria-labelledby="school-heading">
      <CardHeader>
        <CardTitle id="school-heading">School</CardTitle>
      </CardHeader>
      <Facts>
        <Fact label="School type">{request.school_type_label}</Fact>
        <Fact label="Region">{request.region}</Fact>
        <Fact label="City / town">{request.city}</Fact>
        <Fact label="Students">{request.student_band_label}</Fact>
        <Fact label="Campuses">{request.campuses_label}</Fact>
        <Fact label="Current system">{request.current_system_label}</Fact>
        {request.website && (
          <Fact label="Website">
            <a
              href={
                /^https?:\/\//i.test(request.website)
                  ? request.website
                  : `https://${request.website}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="text-success underline underline-offset-2"
            >
              {request.website.replace(/^https?:\/\//i, "")}
            </a>
          </Fact>
        )}
      </Facts>
    </Card>
  );
}

/** "Thu 26 Nov · Morning (8am – 12pm)", or whichever half is known. */
function bestTime(request: RequestDetail): string {
  const day = request.preferred_date ? shortDay(request.preferred_date) : "";
  return [day, request.preferred_time_label].filter(Boolean).join(" · ");
}

export function ContactCard({ request }: { request: RequestDetail }) {
  const tel = telHref(request.contact_phone);
  const whatsapp = request.whatsapp_ok
    ? whatsappHref(
        request.contact_phone,
        `Hello ${request.contact_name}, this is the KenteEdu team about your request ${request.reference}.`,
      )
    : null;
  const phone = request.contact_phone_display || request.contact_phone;

  return (
    <Card aria-labelledby="contact-heading">
      <CardHeader>
        <CardTitle id="contact-heading">Contact person</CardTitle>
      </CardHeader>
      <Facts>
        <Fact label="Contact">{request.contact_name}</Fact>
        <Fact label="Role">{request.contact_role_label}</Fact>
        <Fact label="Phone">
          {phone}
          {request.whatsapp_ok && phone ? " · WhatsApp OK" : ""}
        </Fact>
        <Fact label="Email">{request.contact_email}</Fact>
        <Fact label="Preferred contact">{request.contact_method_label}</Fact>
        <Fact label="Best time">{bestTime(request)}</Fact>
      </Facts>
      {(tel || whatsapp || request.contact_email) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {tel && (
            <Button asChild variant="brand" size="sm">
              <a href={tel}>
                <Phone aria-hidden="true" /> Call
              </a>
            </Button>
          )}
          {whatsapp && (
            <Button asChild variant="outline" size="sm">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden="true" /> WhatsApp
              </a>
            </Button>
          )}
          {request.contact_email && (
            <Button asChild variant="outline" size="sm">
              <a
                href={`mailto:${request.contact_email}?subject=${encodeURIComponent(`Your KenteEdu request ${request.reference}`)}`}
              >
                <Send aria-hidden="true" /> Email
              </a>
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

export function NeedsCard({ request }: { request: RequestDetail }) {
  return (
    <Card aria-labelledby="needs-heading">
      <CardHeader>
        <CardTitle id="needs-heading">What they need</CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-5">
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Fact label="Plan interest">{request.plan_label}</Fact>
          <Fact label="Wants to start">{request.start_term_label}</Fact>
        </dl>

        {request.optional_module_labels.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-sans text-caption text-muted">Optional modules</p>
            <ul className="flex flex-wrap gap-2">
              {request.optional_module_labels.map((label) => (
                <li key={label}>
                  <Badge tone="accent">{label}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}

        {request.estimates.map((estimate) => (
          <p
            key={estimate.plan}
            className="flex items-start gap-3 rounded-lg bg-info-soft px-4 py-3.5 font-sans text-body-sm text-info-ink"
          >
            <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span>
              <strong>Estimate:</strong> {estimate.sentence}
            </span>
          </p>
        ))}

        {request.notes && (
          <div className="flex flex-col gap-1">
            <p className="font-sans text-caption text-muted">Their message</p>
            <blockquote className="rounded-lg border-l-4 border-accent bg-surface-subtle px-4 py-3 font-sans text-body-sm whitespace-pre-line text-ink">
              {request.notes}
            </blockquote>
          </div>
        )}
      </div>
    </Card>
  );
}
