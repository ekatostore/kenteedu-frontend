import { Compass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { MarketingShell } from "@/components/layout/marketing-shell";
import { StatusPanel } from "@/components/layout/status-panel";
import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/** Root 404 — covers every unknown URL, so it brings its own header and footer. */
export default function NotFound() {
  return (
    <MarketingShell>
      <StatusPanel
        icon={<Compass aria-hidden="true" className="size-8" />}
        eyebrow="Error 404"
        title="We couldn’t find that page"
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/">Go to the home page</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={primaryCta.href}>{primaryCta.label}</Link>
            </Button>
          </>
        }
      >
        <p>
          The link may be old or mistyped. If you were trying to reach your school’s sign-in page,
          use{" "}
          <Link href="/sign-in" className="font-semibold text-success underline">
            School sign in
          </Link>
          .
        </p>
      </StatusPanel>
    </MarketingShell>
  );
}
