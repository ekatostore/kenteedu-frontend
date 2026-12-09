import { cn } from "../lib/cn";

const heights = {
  xs: "h-1",
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-3.5",
  xl: "h-7",
} as const;

export interface KenteStripeProps {
  variant?: "primary" | "alt";
  size?: keyof typeof heights;
  className?: string;
}

export function KenteStripe({ variant = "primary", size = "lg", className }: KenteStripeProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("relative w-full shrink-0 overflow-hidden", heights[size], className)}
    >
      <div
        data-kente-weave={variant}
        className={cn(
          "absolute inset-y-0 -right-24 -left-24",
          variant === "primary" ? "bg-kente" : "bg-kente-alt",
        )}
      />
    </div>
  );
}
