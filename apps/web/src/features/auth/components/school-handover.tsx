import { ArrowRight, Lock } from "lucide-react";

import { Button } from "@repo/ui/button";
import { schoolHost, schoolUrl } from "@/lib/tenant";

import type { School } from "../api";
import { rememberSchool } from "../remembered-school";
import { AuthHeading } from "./auth-heading";
import { SchoolCard } from "./school-card";

export interface SchoolHandoverProps {
  school: School;
  onChangeSchool: () => void;
  autoFocusHeading?: boolean;
}

/**
 * Step 2: each school signs in on its own address (<school>.<root>/sign-in), where its
 * sign-in page, two-step and password reset live. This site only finds the school, remembers
 * it on this device, and sends the person there.
 */
export function SchoolHandover({
  school,
  onChangeSchool,
  autoFocusHeading = false,
}: SchoolHandoverProps) {
  const host = schoolHost(school.slug);
  return (
    <div className="flex flex-col gap-7">
      <AuthHeading
        focusOnMount={autoFocusHeading}
        title={`Sign in at ${school.name}`}
        lead={
          <p>
            Your school has its own sign-in page. Sign in there with the email or phone number your
            school has for you.
          </p>
        }
      />
      <SchoolCard
        school={school}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={onChangeSchool}
            aria-label={`Change school (currently ${school.name})`}
          >
            Change
          </Button>
        }
      />
      <Button asChild size="lg" className="w-full">
        <a href={schoolUrl(school.slug, "/sign-in")} onClick={() => rememberSchool(school)}>
          Continue to {school.name}
          <ArrowRight aria-hidden="true" />
        </a>
      </Button>
      <p className="flex items-start gap-2 text-caption text-muted">
        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Bookmark <span className="font-semibold break-all text-ink-soft">{host}</span> to go
          straight there next time.
        </span>
      </p>
    </div>
  );
}
