import { Card } from "@repo/ui/card";
import { PageHeader } from "@repo/ui/page-header";
import { Construction } from "lucide-react";

export interface ComingSoonProps {
  eyebrow: string;
  title: string;
  /** Design screen numbers this page will follow, e.g. "02/03". */
  screens: string;
}

/** A page that's in a later console stage. The API behind it already works. */
export function ComingSoon({ eyebrow, title, screens }: ComingSoonProps) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} />
      <Card className="flex max-w-2xl items-start gap-4">
        <Construction aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-accent-ink" />
        <div className="flex flex-col gap-1 font-sans">
          <p className="text-body font-semibold text-ink">
            This page comes in the next console stage.
          </p>
          <p className="text-body-sm text-muted">
            It will follow design {screens}. Everything it needs is already in the API, so until
            then the Django admin can do the same job.
          </p>
        </div>
      </Card>
    </>
  );
}
