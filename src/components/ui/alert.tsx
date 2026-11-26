import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

type AlertTone = "info" | "success" | "warning" | "danger";

const toneStyles: Record<AlertTone, { className: string; Icon: LucideIcon }> = {
  info: { className: "bg-info-soft text-info-ink", Icon: Info },
  success: { className: "bg-success-soft text-success-ink", Icon: CircleCheck },
  warning: { className: "bg-warning-soft text-warning-ink", Icon: TriangleAlert },
  danger: { className: "bg-danger-soft text-danger-ink", Icon: CircleAlert },
};

export interface AlertProps extends Omit<ComponentProps<"div">, "title"> {
  tone?: AlertTone;
  title?: ReactNode;
}

/**
 * Inline message. It is not announced by itself: pass role="alert" for errors that appear
 * after an action, or role="status" for confirmations.
 */
export function Alert({ tone = "info", title, className, children, ...props }: AlertProps) {
  const { className: toneClassName, Icon } = toneStyles[tone];

  return (
    <div
      data-slot="alert"
      className={cn(
        "flex items-start gap-3 rounded-lg px-4 py-3.5 text-body-sm",
        toneClassName,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
