"use client";

import { useEffect, useRef, type ReactNode } from "react";

export interface AuthHeadingProps {
  title: ReactNode;
  lead?: ReactNode;
  focusOnMount?: boolean;
}

export function AuthHeading({ title, lead, focusOnMount = false }: AuthHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);

  return (
    <div className="flex flex-col gap-2">
      <h1 ref={ref} tabIndex={-1} className="text-display-md text-ink outline-none">
        {title}
      </h1>
      {lead && <div className="text-body text-muted">{lead}</div>}
    </div>
  );
}

export function OrDivider() {
  return (
    <p className="flex items-center gap-3 text-caption font-semibold text-muted uppercase before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
      or
    </p>
  );
}
