import { CircleAlert } from "lucide-react";
import { useId, type Ref } from "react";

import { cn } from "@/lib/utils";

export interface ErrorSummaryItem {
  /** id of the control to move focus to. */
  id: string;
  message: string;
}

export interface ErrorSummaryProps {
  errors: readonly ErrorSummaryItem[];
  /** Called when a link is chosen; move focus to the control (and reveal it if hidden). */
  onSelect: (id: string) => void;
  title?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Lists every problem after a failed submit, with links to each field (GOV.UK pattern).
 * Move focus here when it appears so screen-reader users hear the problems straight away.
 */
export function ErrorSummary({
  errors,
  onSelect,
  title = "There’s a problem with your answers",
  className,
  ref,
}: ErrorSummaryProps) {
  const titleId = useId();
  if (errors.length === 0) return null;

  return (
    <div
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-slot="error-summary"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border-2 border-danger bg-danger-soft p-5 text-danger-ink",
        className,
      )}
    >
      <h2 id={titleId} className="flex items-center gap-2 font-sans text-title">
        <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
        {title}
      </h2>
      <ul className="flex flex-col gap-1.5 text-body-sm">
        {errors.map((error) => (
          <li key={error.id}>
            <a
              href={`#${error.id}`}
              onClick={(event) => {
                event.preventDefault();
                onSelect(error.id);
              }}
              className="font-semibold underline decoration-1 underline-offset-2 hover:decoration-2"
            >
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
