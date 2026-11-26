import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Props a form control needs so its label, hint and error are announced together. */
export interface FieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  "aria-required": true | undefined;
}

function useDescriptionIds(baseId: string, hint: ReactNode, error: string | undefined) {
  const hintId = hint ? `${baseId}-hint` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return { hintId, errorId, describedBy };
}

function FieldError({ id, children }: { id: string | undefined; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-caption font-semibold text-danger">
      <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function RequiredMark() {
  // Hidden from assistive tech: the control itself carries aria-required.
  return (
    <span aria-hidden="true" className="text-danger">
      {" *"}
    </span>
  );
}

export interface FieldProps {
  label: ReactNode;
  /** Render the control, spreading the props onto it: {(control) => <Input {...control} />} */
  children: (control: FieldControlProps) => ReactNode;
  hint?: ReactNode;
  error?: string | undefined;
  required?: boolean;
  /** Show "(optional)" after the label. Use when most fields in a form are required. */
  optional?: boolean;
  id?: string;
  className?: string;
}

/**
 * Label + control + hint + error, wired for accessibility.
 * Uses React hooks, so render it inside a Client Component (all our forms are).
 */
export function Field({
  label,
  children,
  hint,
  error,
  required = false,
  optional = false,
  id: idProp,
  className,
}: FieldProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const { hintId, errorId, describedBy } = useDescriptionIds(id, hint, error);

  return (
    <div
      data-slot="field"
      data-invalid={error ? "" : undefined}
      className={cn("flex min-w-0 flex-col gap-1.5", className)}
    >
      <label htmlFor={id} className="text-label text-ink-soft">
        {label}
        {required && <RequiredMark />}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint && (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export interface FieldSetProps {
  legend: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  error?: string | undefined;
  required?: boolean;
  className?: string;
}

/** Groups related controls (radio cards, checkbox lists) under one accessible name. */
export function FieldSet({
  legend,
  children,
  hint,
  error,
  required = false,
  className,
}: FieldSetProps) {
  const baseId = useId();
  const { hintId, errorId, describedBy } = useDescriptionIds(baseId, hint, error);

  return (
    <fieldset
      data-slot="fieldset"
      data-invalid={error ? "" : undefined}
      aria-describedby={describedBy}
      className={cn("min-w-0", className)}
    >
      <legend className="mb-2 text-label text-ink-soft">
        {legend}
        {required && <RequiredMark />}
      </legend>
      {hint && (
        <p id={hintId} className="mb-3 text-caption text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <div className="mt-2">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}
    </fieldset>
  );
}
