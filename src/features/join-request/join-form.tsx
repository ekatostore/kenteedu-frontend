"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useForm, type FieldErrors } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorSummary, type ErrorSummaryItem } from "@/components/ui/error-summary";
import { Field, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioCard } from "@/components/ui/radio-card";
import { Textarea } from "@/components/ui/textarea";
import { optionalModules } from "@/config/modules";
import { siteConfig } from "@/config/site";
import { ApiError } from "@/lib/api/errors";
import { addDays, regions, todayInGhana } from "@/lib/ghana";
import { cn } from "@/lib/utils";

import { FormSection, stepHeadingId } from "./components/form-section";
import { SuccessPanel } from "./components/success-panel";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import {
  callTimes,
  campusCounts,
  contactMethods,
  contactRoles,
  currentSystems,
  planChoices,
  schoolTypes,
  startTerms,
  studentBands,
} from "./options";
import { readPrefill } from "./prefill";
import {
  emptyJoinRequest,
  joinFieldOrder,
  joinRequestSchema,
  joinSteps,
  stepOfField,
  type JoinRequest,
  type JoinRequestField,
  type JoinRequestInput,
} from "./schema";
import { fromApiField, submitJoinRequest, type JoinRequestReceipt } from "./submit";

const TOTAL_STEPS = joinSteps.length;
const LAST_STEP = TOTAL_STEPS - 1;
const DRAFT_SAVE_DELAY_MS = 500;

export const fieldId = (name: JoinRequestField) => `join-${name}`;

type Status =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "success"; data: JoinRequest; receipt: JoinRequestReceipt };

type FocusRequest =
  | { target: "summary" }
  | { target: "success" }
  | { target: "step"; step: number }
  | { target: "field"; id: string };

// "Today" only exists in the browser; the server renders no min/max and the client fills them in.
const noSubscription = () => () => {};
function useTodayInGhana(): string | undefined {
  return useSyncExternalStore(noSubscription, todayInGhana, () => undefined);
}

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <option value="" disabled>
      {children}
    </option>
  );
}

export interface JoinFormProps {
  /** Sidebar content ("What happens next"); hidden once the request is sent. */
  aside: ReactNode;
}

/**
 * "Request to join" form.
 * - Desktop: four numbered sections on one page. Phones: one step at a time (Back / Next).
 * - Validates a field when you leave it, then as you type. A failed submit shows a linked
 *   error summary and moves focus to it; on phones it jumps to the step with the problem.
 * - Answers are kept as a draft in this tab; ?plan= and ?students= links pre-fill the form.
 */
export function JoinForm({ aside }: JoinFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    trigger,
    setError,
    subscribe,
    formState: { errors, isSubmitting },
  } = useForm<JoinRequestInput, unknown, JoinRequest>({
    resolver: zodResolver(joinRequestSchema),
    defaultValues: emptyJoinRequest,
    mode: "onTouched",
  });

  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const summaryRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);
  const today = useTodayInGhana();

  // Restore this tab's draft, then apply ?plan= / ?students= from pricing links.
  useEffect(() => {
    startedAtRef.current = Date.now();
    const draft = loadDraft();
    const prefill = readPrefill(window.location.search);
    if (draft || Object.keys(prefill).length > 0) {
      reset({ ...emptyJoinRequest, ...draft, ...prefill });
    }
  }, [reset]);

  // Save a draft shortly after the person stops typing.
  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => saveDraft(values), DRAFT_SAVE_DELAY_MS);
      },
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe]);

  // Move focus once the DOM shows the new step, error summary or confirmation.
  useEffect(() => {
    if (!focusRequest) return;
    let element: HTMLElement | null = null;
    if (focusRequest.target === "summary") element = summaryRef.current;
    else if (focusRequest.target === "success") element = successHeadingRef.current;
    else if (focusRequest.target === "step")
      element = document.getElementById(stepHeadingId(focusRequest.step + 1));
    else element = document.getElementById(focusRequest.id);

    if (!element) return;
    element.focus({ preventScroll: true });
    // Honours `scroll-behavior` (smooth, or instant with reduced motion) and scroll-padding.
    element.scrollIntoView?.({ block: focusRequest.target === "field" ? "center" : "start" });
  }, [focusRequest]);

  useEffect(() => {
    if (status.kind === "success") document.title = `Request received · ${siteConfig.name}`;
  }, [status.kind]);

  const summaryItems: ErrorSummaryItem[] = joinFieldOrder.flatMap((name) => {
    const message = errors[name]?.message;
    return typeof message === "string" ? [{ id: fieldId(name), message }] : [];
  });

  const goToStep = (next: number) => {
    setStep(next);
    setFocusRequest({ target: "step", step: next });
  };

  const handleNext = async () => {
    const fields = joinSteps[step]?.fields ?? [];
    if (await trigger([...fields], { shouldFocus: true })) goToStep(step + 1);
  };

  const revealField = useCallback((id: string) => {
    const fieldStep = stepOfField(id.replace(/^join-/, "") as JoinRequestField);
    if (fieldStep >= 0) setStep(fieldStep);
    setFocusRequest({ target: "field", id });
  }, []);

  const showProblems = (fields: readonly JoinRequestField[]) => {
    const first = joinFieldOrder.find((name) => fields.includes(name));
    if (first) setStep(stepOfField(first));
    setSummaryVisible(true);
    setFocusRequest({ target: "summary" });
  };

  const onInvalid = (formErrors: FieldErrors<JoinRequestInput>) => {
    showProblems(joinFieldOrder.filter((name) => formErrors[name]));
  };

  const onValid = async (data: JoinRequest) => {
    setStatus({ kind: "idle" });
    try {
      const receipt = await submitJoinRequest(data, {
        honeypot: honeypotRef.current?.value ?? "",
        elapsedMs: Date.now() - startedAtRef.current,
      });
      clearDraft();
      setStatus({ kind: "success", data, receipt });
      setFocusRequest({ target: "success" });
    } catch (error) {
      if (error instanceof ApiError) {
        const rejected: JoinRequestField[] = [];
        for (const [path, messages] of Object.entries(error.fieldErrors)) {
          const field = fromApiField(path);
          if (field && messages[0]) {
            setError(field, { type: "server", message: messages[0] });
            rejected.push(field);
          }
        }
        if (rejected.length > 0) {
          showProblems(rejected);
          return;
        }
      }
      setStatus({
        kind: "error",
        message:
          error instanceof ApiError
            ? error.message
            : "Something went wrong. Your answers are saved — please try again.",
      });
    }
  };

  if (status.kind === "success") {
    return (
      <SuccessPanel data={status.data} receipt={status.receipt} headingRef={successHeadingRef} />
    );
  }

  const sectionProps = (index: number) => ({
    number: index + 1,
    total: TOTAL_STEPS,
    title: joinSteps[index]?.title ?? "",
    current: step === index,
  });

  const consentErrorId = `${fieldId("consent")}-error`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
      <form
        noValidate
        aria-label="Request to join"
        aria-describedby="join-required-note"
        onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)}
        className="flex min-w-0 flex-col gap-5"
      >
        {/* Phone progress bar (the step number is in each section's heading). */}
        <div
          aria-hidden="true"
          className="h-1.5 overflow-hidden rounded-full bg-surface-muted md:hidden"
        >
          <div
            className="h-full origin-left rounded-full bg-success transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${(step + 1) / TOTAL_STEPS})` }}
          />
        </div>

        {summaryVisible && (
          <ErrorSummary ref={summaryRef} errors={summaryItems} onSelect={revealField} />
        )}

        {/* Honeypot: invisible to people and assistive tech; bots tend to fill it in. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="join-hp">Leave this field empty</label>
          <input
            ref={honeypotRef}
            id="join-hp"
            name="organisation_reference"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <FormSection {...sectionProps(0)}>
          <div className="grid gap-x-4.5 gap-y-4 sm:grid-cols-2">
            <Field
              id={fieldId("schoolName")}
              label="School name"
              required
              error={errors.schoolName?.message}
              className="sm:col-span-2"
            >
              {(control) => (
                <Input {...control} {...register("schoolName")} autoComplete="organization" />
              )}
            </Field>
            <Field
              id={fieldId("schoolType")}
              label="School type"
              required
              error={errors.schoolType?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("schoolType")}>
                  <Placeholder>Choose a type</Placeholder>
                  {schoolTypes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field id={fieldId("region")} label="Region" required error={errors.region?.message}>
              {(control) => (
                <NativeSelect {...control} {...register("region")}>
                  <Placeholder>Choose a region</Placeholder>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field id={fieldId("city")} label="City / town" required error={errors.city?.message}>
              {(control) => (
                <Input {...control} {...register("city")} autoComplete="address-level2" />
              )}
            </Field>
            <Field
              id={fieldId("studentBand")}
              label="Number of students"
              required
              error={errors.studentBand?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("studentBand")}>
                  <Placeholder>Choose a range</Placeholder>
                  {studentBands.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field
              id={fieldId("campuses")}
              label="Number of campuses"
              error={errors.campuses?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("campuses")}>
                  {campusCounts.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field
              id={fieldId("website")}
              label="School website"
              optional
              error={errors.website?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("website")}
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  placeholder="e.g. accragrace.edu.gh"
                />
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection {...sectionProps(1)}>
          <div className="grid gap-x-4.5 gap-y-4 sm:grid-cols-2">
            <Field
              id={fieldId("fullName")}
              label="Full name"
              required
              error={errors.fullName?.message}
            >
              {(control) => <Input {...control} {...register("fullName")} autoComplete="name" />}
            </Field>
            <Field id={fieldId("role")} label="Your role" required error={errors.role?.message}>
              {(control) => (
                <NativeSelect {...control} {...register("role")}>
                  <Placeholder>Choose your role</Placeholder>
                  {contactRoles.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field
              id={fieldId("phone")}
              label="Phone number"
              required
              hint="We’ll call you on this number."
              error={errors.phone?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("phone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="e.g. 024 813 5520"
                />
              )}
            </Field>
            <Field
              id={fieldId("email")}
              label="Email"
              required
              hint="We’ll send your confirmation here."
              error={errors.email?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("email")}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                />
              )}
            </Field>
          </div>
          <Checkbox
            id={fieldId("whatsapp")}
            label="You can contact me on WhatsApp at this number"
            {...register("whatsapp")}
          />
        </FormSection>

        <FormSection {...sectionProps(2)}>
          <FieldSet
            legend="Which plan are you interested in?"
            required
            error={errors.plan?.message}
          >
            <div className="grid gap-2.5 sm:grid-cols-3">
              {planChoices.map((option, index) => (
                <RadioCard
                  key={option.value}
                  id={index === 0 ? fieldId("plan") : undefined}
                  value={option.value}
                  title={option.label}
                  description={option.description}
                  {...register("plan")}
                />
              ))}
            </div>
          </FieldSet>

          <FieldSet
            legend="Optional modules you’re interested in"
            hint="Choose any you might need. You can change this later."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {optionalModules.map((module, index) => (
                <Checkbox
                  key={module.id}
                  id={index === 0 ? fieldId("modules") : undefined}
                  value={module.id}
                  label={module.name}
                  {...register("modules")}
                />
              ))}
            </div>
          </FieldSet>

          <div className="grid gap-x-4.5 gap-y-4 sm:grid-cols-2">
            <Field
              id={fieldId("currentSystem")}
              label="What do you use today?"
              optional
              error={errors.currentSystem?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("currentSystem")}>
                  <option value="">Choose one</option>
                  {currentSystems.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field
              id={fieldId("startTerm")}
              label="When would you like to start?"
              optional
              error={errors.startTerm?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("startTerm")}>
                  <option value="">Choose one</option>
                  {startTerms.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection {...sectionProps(3)}>
          <FieldSet
            legend="How would you like to talk to us?"
            required
            error={errors.contactMethod?.message}
          >
            <div className="grid gap-2.5 sm:grid-cols-3">
              {contactMethods.map((option, index) => (
                <RadioCard
                  key={option.value}
                  id={index === 0 ? fieldId("contactMethod") : undefined}
                  value={option.value}
                  title={option.label}
                  description={option.description}
                  {...register("contactMethod")}
                />
              ))}
            </div>
          </FieldSet>

          <div className="grid gap-x-4.5 gap-y-4 sm:grid-cols-2">
            <Field
              id={fieldId("preferredDate")}
              label="Preferred date"
              optional
              hint="Monday to Friday, within the next 3 months."
              error={errors.preferredDate?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...register("preferredDate")}
                  type="date"
                  min={today}
                  max={today ? addDays(today, 90) : undefined}
                />
              )}
            </Field>
            <Field
              id={fieldId("preferredTime")}
              label="Preferred time"
              error={errors.preferredTime?.message}
            >
              {(control) => (
                <NativeSelect {...control} {...register("preferredTime")}>
                  {callTimes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </div>

          <Field
            id={fieldId("notes")}
            label="Anything else we should know?"
            optional
            error={errors.notes?.message}
          >
            {(control) => (
              <Textarea
                {...control}
                {...register("notes")}
                rows={3}
                placeholder="e.g. we want to start with fees and report cards first"
              />
            )}
          </Field>
        </FormSection>

        <section
          aria-label="Send your request"
          className={cn(
            "flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-7",
            step !== LAST_STEP && "max-md:hidden",
          )}
        >
          <div className="flex flex-col gap-2">
            <Checkbox
              id={fieldId("consent")}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? consentErrorId : undefined}
              aria-required
              label={
                <>
                  I agree that {siteConfig.name} may contact me about onboarding and store these
                  details as described in the{" "}
                  <Link href="/privacy" className="font-semibold text-success underline">
                    privacy notice
                  </Link>
                  .{" "}
                  <span aria-hidden="true" className="text-danger">
                    *
                  </span>
                </>
              }
              {...register("consent")}
            />
            {errors.consent?.message && (
              <p id={consentErrorId} className="pl-8 text-caption font-semibold text-danger">
                {errors.consent.message}
              </p>
            )}
          </div>

          {status.kind === "error" && (
            <Alert tone="danger" role="alert" title="We couldn’t send your request">
              {status.message}
            </Alert>
          )}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 text-caption text-muted">
              <p id="join-required-note">
                Fields marked <span className="text-danger">*</span> are required.
              </p>
              <p>Your answers are saved on this device until you send them.</p>
            </div>
            <Button type="submit" size="lg" loading={isSubmitting} loadingText="Sending request…">
              <Send aria-hidden="true" />
              Send request
            </Button>
          </div>
        </section>

        {/* Phone step navigation. */}
        <div className="sticky bottom-0 z-10 -mx-5 flex gap-3 border-t border-line bg-surface-raised px-5 py-4 md:hidden">
          {step > 0 && (
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => goToStep(step - 1)}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
          )}
          {step < LAST_STEP && (
            <Button size="lg" className="flex-2" onClick={() => void handleNext()}>
              Next
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </div>
      </form>

      <aside aria-label="About onboarding" className="lg:sticky lg:top-24">
        {aside}
      </aside>
    </div>
  );
}
