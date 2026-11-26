"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ErrorSummary, type ErrorSummaryItem } from "@/components/ui/error-summary";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { primaryCta } from "@/config/navigation";
import { ApiError } from "@/lib/api/errors";

import {
  contactFieldOrder,
  contactSchema,
  contactTopics,
  emptyContactMessage,
  isContactTopic,
  MESSAGE_MAX,
  type ContactField,
  type ContactMessage,
  type ContactMessageInput,
} from "./schema";
import { fromApiField, sendContactMessage, type ContactReceipt } from "./submit";

export const contactFieldId = (name: ContactField) => `contact-${name}`;

type Status =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "sent"; receipt: ContactReceipt; data: ContactMessage };

const linkClasses = "font-semibold underline underline-offset-2";

/**
 * Contact form. Validates a field when you leave it; a failed submit shows a linked error
 * summary and moves focus to it. ?topic=pricing (etc.) pre-selects the topic.
 */
export function ContactForm() {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ContactMessageInput, unknown, ContactMessage>({
    resolver: zodResolver(contactSchema),
    defaultValues: emptyContactMessage,
    mode: "onTouched",
  });
  const topic = useWatch({ control, name: "topic" });
  const message = useWatch({ control, name: "message" });

  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Bumped on every failed submit: shows the summary and moves focus to it.
  const [summaryRequest, setSummaryRequest] = useState(0);

  const summaryRef = useRef<HTMLDivElement>(null);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);

  useEffect(() => {
    startedAtRef.current = Date.now();
    const topicParam = new URLSearchParams(window.location.search).get("topic");
    if (isContactTopic(topicParam)) setValue("topic", topicParam);
  }, [setValue]);

  useEffect(() => {
    if (summaryRequest > 0) summaryRef.current?.focus();
  }, [summaryRequest]);

  useEffect(() => {
    if (status.kind === "sent") sentHeadingRef.current?.focus();
  }, [status.kind]);

  const showSummary = () => setSummaryRequest((count) => count + 1);

  const onValid = async (data: ContactMessage) => {
    setStatus({ kind: "idle" });
    try {
      const receipt = await sendContactMessage(data, {
        honeypot: honeypotRef.current?.value ?? "",
        elapsedMs: Date.now() - startedAtRef.current,
      });
      setStatus({ kind: "sent", receipt, data });
    } catch (error) {
      if (error instanceof ApiError) {
        let rejected = false;
        for (const [path, messages] of Object.entries(error.fieldErrors)) {
          const field = fromApiField(path);
          if (field && messages[0]) {
            setError(field, { type: "server", message: messages[0] });
            rejected = true;
          }
        }
        if (rejected) {
          showSummary();
          return;
        }
      }
      setStatus({
        kind: "error",
        message:
          error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      });
    }
  };

  if (status.kind === "sent") {
    const { data, receipt } = status;
    const firstName = data.fullName.split(/\s+/)[0] ?? data.fullName;
    return (
      <div className="flex flex-col items-start gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-8">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full bg-success-soft text-success-ink"
        >
          <CircleCheck className="size-6" />
        </span>
        <h2 ref={sentHeadingRef} tabIndex={-1} className="text-display-md outline-none">
          Thanks, {firstName} — your message is on its way.
        </h2>
        <p className="text-body text-muted">
          We’ll reply to <span className="font-semibold break-all text-ink">{data.replyTo}</span>{" "}
          within one working day.
        </p>
        <p className="text-body-sm text-muted">
          Reference <span className="font-mono font-semibold text-ink">{receipt.reference}</span>
        </p>
        <Button
          variant="outline"
          onClick={() => {
            reset(emptyContactMessage);
            setSummaryRequest(0);
            setStatus({ kind: "idle" });
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  const summaryItems: ErrorSummaryItem[] =
    summaryRequest > 0
      ? contactFieldOrder.flatMap((name) => {
          const fieldMessage = errors[name]?.message;
          return fieldMessage ? [{ id: contactFieldId(name), message: fieldMessage }] : [];
        })
      : [];

  return (
    <form
      noValidate
      aria-labelledby="contact-form-title"
      onSubmit={(event) => void handleSubmit(onValid, showSummary)(event)}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="contact-form-title" className="text-display-md">
          Send us a message
        </h2>
        <p className="text-body-sm text-muted">We reply within one working day.</p>
      </div>

      <ErrorSummary
        ref={summaryRef}
        errors={summaryItems}
        onSelect={(id) => document.getElementById(id)?.focus()}
      />

      {/* Honeypot: invisible to people and assistive tech; bots tend to fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-hp">Leave this field empty</label>
        <input
          ref={honeypotRef}
          id="contact-hp"
          name="organisation_reference"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="grid gap-x-4.5 gap-y-4 sm:grid-cols-2">
        <Field
          id={contactFieldId("fullName")}
          label="Your name"
          error={errors.fullName?.message}
          required
        >
          {(controlProps) => (
            <Input {...controlProps} {...register("fullName")} autoComplete="name" />
          )}
        </Field>
        <Field
          id={contactFieldId("replyTo")}
          label="Phone number or email"
          hint="Where should we reply?"
          error={errors.replyTo?.message}
          required
        >
          {(controlProps) => (
            <Input
              {...controlProps}
              {...register("replyTo")}
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>
        <Field
          id={contactFieldId("schoolName")}
          label="School name"
          error={errors.schoolName?.message}
          optional
        >
          {(controlProps) => (
            <Input {...controlProps} {...register("schoolName")} autoComplete="organization" />
          )}
        </Field>
        <Field
          id={contactFieldId("topic")}
          label="What is it about?"
          error={errors.topic?.message}
          required
        >
          {(controlProps) => (
            <NativeSelect {...controlProps} {...register("topic")}>
              <option value="" disabled>
                Choose a topic
              </option>
              {contactTopics.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      {topic === "new-school" && (
        <Alert tone="info" title="Ready to get started?">
          The quickest way is the{" "}
          <Link href={primaryCta.href} className={linkClasses}>
            Request to join form
          </Link>{" "}
          — it takes about three minutes and our onboarding team calls you back.
        </Alert>
      )}
      {topic === "support" && (
        <Alert tone="info" title="Parents, students and staff">
          Your school office can reset passwords and correct records fastest — please contact them
          first. School administrators: tell us your school’s address and what you need.
        </Alert>
      )}

      <Field
        id={contactFieldId("message")}
        label="Message"
        hint={`Up to ${MESSAGE_MAX.toLocaleString("en-GB")} characters.`}
        error={errors.message?.message}
        required
      >
        {(controlProps) => <Textarea {...controlProps} {...register("message")} rows={6} />}
      </Field>
      <p aria-hidden="true" className="-mt-3 self-end text-caption text-muted tabular-nums">
        {message.length.toLocaleString("en-GB")} / {MESSAGE_MAX.toLocaleString("en-GB")}
      </p>

      {status.kind === "error" && (
        <Alert tone="danger" role="alert" title="Your message wasn’t sent">
          {status.message}
        </Alert>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-caption text-muted">
          We’ll only use your details to reply.{" "}
          <Link href="/privacy" className={linkClasses}>
            Privacy notice
          </Link>
        </p>
        <Button
          type="submit"
          size="lg"
          className="sm:self-auto"
          loading={isSubmitting}
          loadingText="Sending…"
        >
          <Send aria-hidden="true" />
          Send message
        </Button>
      </div>
    </form>
  );
}
