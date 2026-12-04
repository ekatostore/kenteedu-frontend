"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { primaryCta } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { ApiError } from "@/lib/api/errors";
import { normalizeSchoolAddress, schoolHost, schoolUrl } from "@/lib/tenant";

import { getSchool, searchSchools, type School } from "../api";
import { findSchoolSchema, type FindSchool, type FindSchoolInput } from "../schemas";
import { AuthHeading, OrDivider } from "./auth-heading";
import { SchoolCard } from "./school-card";

const FALLBACK_ERROR = "Something went wrong. Please try again.";

export interface SchoolFinderProps {
  onSelect: (school: School) => void;
  /** The school last used on this device, if any. */
  remembered: School | null;
  onForget: () => void;
  /** Shown above the form, e.g. when a ?school= link points nowhere. */
  notice?: ReactNode;
  autoFocusHeading?: boolean;
}

/** Step 1: find the school by its address (northbridge.…) or its name. */
export function SchoolFinder({
  onSelect,
  remembered,
  onForget,
  notice,
  autoFocusHeading = false,
}: SchoolFinderProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FindSchoolInput, unknown, FindSchool>({
    resolver: zodResolver(findSchoolSchema),
    defaultValues: { query: "" },
    mode: "onTouched",
  });

  const [results, setResults] = useState<{ query: string; schools: School[] } | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Cancel a search that is still running when this screen goes away.
  useEffect(() => {
    const pending = abortRef;
    return () => pending.current?.abort();
  }, []);

  // New results (or "no match") → move focus to them so they are announced.
  useEffect(() => {
    if (results) resultsHeadingRef.current?.focus();
  }, [results]);

  async function onSubmit({ query }: FindSchool) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setServiceError(null);

    try {
      const slug = normalizeSchoolAddress(query);
      if (slug) {
        const school = await getSchool(slug, { signal: controller.signal });
        if (school) {
          onSelect(school);
          return;
        }
      }
      const schools = await searchSchools(query, { signal: controller.signal });
      setResults({ query, schools });
    } catch (error) {
      if (controller.signal.aborted) return;
      setResults(null);
      setServiceError(error instanceof ApiError ? error.message : FALLBACK_ERROR);
    }
  }

  const exampleHost = schoolHost("northbridge");

  return (
    <div className="flex flex-col gap-7">
      <AuthHeading
        focusOnMount={autoFocusHeading}
        title="Sign in to your school"
        lead={
          <p>
            Head teachers, staff, parents and students all sign in through their school’s{" "}
            {siteConfig.name} address.
          </p>
        }
      />

      {notice}

      {remembered && (
        <>
          <section aria-labelledby="remembered-school" className="flex flex-col gap-3">
            <h2 id="remembered-school" className="text-label text-ink-soft">
              Last used on this device
            </h2>
            <SchoolCard school={remembered} />
            {/* Straight to the school's own sign-in page: it was chosen here before. */}
            <Button asChild size="lg" className="w-full">
              <a href={schoolUrl(remembered.slug, "/sign-in")}>
                Continue to {remembered.name}
                <ChevronRight aria-hidden="true" />
              </a>
            </Button>
            <button
              type="button"
              onClick={onForget}
              className="min-h-11 cursor-pointer self-center rounded-md px-2 text-label text-ink-soft underline underline-offset-2 hover:text-ink"
            >
              Forget this school on this device
            </button>
          </section>
          <OrDivider />
        </>
      )}

      <form
        role="search"
        aria-label="Find your school"
        noValidate
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-4"
      >
        <Field
          id="find-query"
          label={remembered ? "Use a different school" : "School address or name"}
          hint={
            <>
              For example, <span className="break-all">{exampleHost}</span> or Northbridge Academy
            </>
          }
          error={errors.query?.message}
          required
        >
          {(control) => (
            <Input
              {...control}
              {...register("query")}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>

        {serviceError && (
          <Alert tone="danger" role="alert" title="We couldn’t search for schools">
            {serviceError}
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          variant={remembered ? "outline" : "primary"}
          className="w-full"
          loading={isSubmitting}
          loadingText="Finding your school…"
        >
          <Search aria-hidden="true" />
          Find school
        </Button>
      </form>

      {results && (
        <section aria-labelledby="school-results" className="flex flex-col gap-3">
          <h2
            id="school-results"
            ref={resultsHeadingRef}
            tabIndex={-1}
            className="text-title text-ink outline-none"
          >
            {results.schools.length === 0
              ? `No school matches “${results.query}”`
              : results.schools.length === 1
                ? "1 school found"
                : `${results.schools.length} schools found`}
          </h2>

          {results.schools.length === 0 ? (
            <div className="flex flex-col gap-2 text-body-sm text-muted">
              <p>
                Check the spelling, or try the address your school gave you. Your school office can
                tell you what it is.
              </p>
              <p>
                Is your school new to {siteConfig.name}?{" "}
                <Link
                  href={primaryCta.href}
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  Request to join
                </Link>
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.schools.map((school) => (
                <li key={school.slug}>
                  <button
                    type="button"
                    onClick={() => onSelect(school)}
                    className="hover-tint block w-full cursor-pointer rounded-xl text-left"
                  >
                    <SchoolCard
                      school={school}
                      action={<ChevronRight aria-hidden="true" className="size-5 text-muted" />}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
